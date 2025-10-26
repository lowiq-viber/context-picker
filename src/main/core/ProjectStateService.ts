import * as path from 'path';
import * as fs from 'fs/promises';
import { createHash } from 'crypto';

import type {
  CanonicalProjectState,
  PersistedProjectState,
  ProjectStateBroadcast,
  ProjectStateUpdateReason,
  FileTreeNode,
  FileState,
  FileFilters,
} from '../../shared/types';
import { countTokens, getAllFiles } from '../../shared/utils';
import type { FileSystemService } from './FileSystemService';
import type { StorageService } from './StorageService';
import type { FileWatcherService } from './FileWatcherService';
import type { TemplateService } from './TemplateService';
import type { SyncFileMetadataUseCase } from '../use-cases/SyncFileMetadataUseCase';

const DEFAULT_METADATA = '메타데이터 생성을 위해 동기화가 필요합니다.';

type MetadataSnapshot = { metadata?: string; tokens?: number };
interface FileSnapshot {
  hash: string;
  tokens: number;
}

/**
 * ProjectStateService - single source of truth for project state.
 * Handles persistence, reconciliation, and broadcasting to renderer.
 */
export class ProjectStateService {
  private state: CanonicalProjectState = this.createEmptyState();
  private fileHashes: Map<string, string> = new Map();
  private listeners = new Set<(payload: ProjectStateBroadcast) => void>();
  private reconcileQueue: Promise<void> = Promise.resolve();
  private watcherUnsubscribe: (() => void) | null = null;

  constructor(
    private readonly fileSystemService: FileSystemService,
    private readonly storageService: StorageService,
    private readonly fileWatcherService: FileWatcherService,
    private readonly templateService: TemplateService,
    private readonly syncFileMetadataUseCase: SyncFileMetadataUseCase
  ) {}

  /**
   * Load persisted snapshot and reconcile with disk before renderer boot.
   */
  async initialize(): Promise<CanonicalProjectState> {
    const persisted = this.storageService.getCanonicalProjectState();
    if (persisted) {
      this.hydrateFromPersistedState(persisted);
    }

    if (this.state.projectPath) {
      await this.enqueueReconcile('reconcile');
      await this.ensureWatcher();
    }

    return this.getStateSnapshot();
  }

  subscribe(listener: (payload: ProjectStateBroadcast) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getStateSnapshot(): CanonicalProjectState {
    return JSON.parse(JSON.stringify(this.state));
  }

  requestState(reason: ProjectStateUpdateReason = 'manual'): ProjectStateBroadcast {
    return {
      reason,
      state: this.getStateSnapshot(),
    };
  }

  async loadProjectViaDialog(): Promise<boolean> {
    const result = await this.fileSystemService.loadProject();
    if (!result) {
      return false;
    }

    const normalizedPath = this.normalizeProjectPath(result.projectPath);

    await this.stopWatching();
    this.state = {
      ...this.createEmptyState(),
      projectPath: normalizedPath,
    };
    this.fileHashes.clear();
    this.persistState();

    await this.ensureWatcher();
    await this.enqueueReconcile('manual');
    return true;
  }

  async startWatching(projectPath?: string | null): Promise<boolean> {
    if (projectPath) {
      this.state.projectPath = this.normalizeProjectPath(projectPath);
    }
    if (!this.state.projectPath) {
      return false;
    }

    await this.fileWatcherService.startWatching(this.state.projectPath);

    if (!this.watcherUnsubscribe) {
      this.watcherUnsubscribe = this.fileWatcherService.onEvent((event) => {
        if (!this.state.projectPath) {
          return;
        }
        this.enqueueReconcile('filesystem', [event.filePath]);
      });
    }

    return true;
  }

  async stopWatching(): Promise<boolean> {
    await this.fileWatcherService.stopWatching();
    return true;
  }

  async setSelectedFiles(filePaths: string[]): Promise<void> {
    const normalized = filePaths.map((p) => p.replace(/\\/g, '/'));
    this.state = {
      ...this.state,
      selectedFiles: normalized,
      lastUpdatedAt: new Date().toISOString(),
    };
    this.persistState();
    this.broadcast('manual');
  }

  async setFileFilters(fileFilters: Record<string, Partial<FileFilters>>): Promise<void> {
    this.state = {
      ...this.state,
      fileFilters,
      lastUpdatedAt: new Date().toISOString(),
    };
    this.persistState();
    this.broadcast('manual');
  }

  async updateFileTemplate(
    filePath: string,
    templateName: string
  ): Promise<{ success: boolean; error?: string }> {
    if (!this.state.fileStates[filePath]) {
      return { success: false, error: 'File state not found' };
    }

    this.state.fileStates[filePath] = {
      template: templateName,
      synced: false,
    };
    this.state.lastUpdatedAt = new Date().toISOString();
    this.persistState();
    this.broadcast('manual', [filePath]);
    return { success: true };
  }

  async syncFile(
    filePath: string,
    model: string
  ): Promise<{ success: boolean; error?: string }> {
    if (!this.state.projectPath) {
      return { success: false, error: 'No active project path' };
    }

    const fileState = this.state.fileStates[filePath];
    const templateName = fileState?.template || (await this.getDefaultTemplateName());
    const templates = await this.templateService.getAll();
    const template = templates.find((t) => t.name === templateName);
    if (!template) {
      return { success: false, error: `Template not found: ${templateName}` };
    }

    const absolutePath = path.join(this.state.projectPath, filePath);

    try {
      const metadata = await this.syncFileMetadataUseCase.execute(
        { absolutePath, relativePath: filePath },
        template,
        model
      );

      const snapshot = await this.readFileSnapshot(absolutePath);
      if (!snapshot) {
        return { success: false, error: 'File missing during sync' };
      }

      this.fileHashes.set(filePath, snapshot.hash);
      this.state.fileStates[filePath] = {
        template: template.name,
        synced: true,
      };

      this.state.fileTree = this.updateFileNode(this.state.fileTree, filePath, (file) => ({
        ...file,
        metadata,
        tokens: snapshot.tokens,
      }));

      this.state.lastUpdatedAt = new Date().toISOString();
      this.persistState();
      this.broadcast('manual', [filePath]);
      return { success: true };
    } catch (error: any) {
      console.error('[ProjectState] Failed to sync file metadata:', error);
      return { success: false, error: error?.message || 'Failed to sync file metadata' };
    }
  }

  private async ensureWatcher(): Promise<void> {
    if (!this.state.projectPath) {
      return;
    }
    await this.startWatching();
  }

  private hydrateFromPersistedState(persisted: PersistedProjectState): void {
    this.state = {
      projectPath: persisted.projectPath ?? null,
      fileTree: persisted.fileTree ?? [],
      fileStates: persisted.fileStates ?? {},
      selectedFiles: persisted.selectedFiles ?? [],
      fileFilters: persisted.fileFilters ?? {},
      lastUpdatedAt: persisted.lastUpdatedAt ?? new Date().toISOString(),
    };
    this.fileHashes = new Map(Object.entries(persisted.fileHashes ?? {}));
  }

  private createEmptyState(): CanonicalProjectState {
    return {
      projectPath: null,
      fileTree: [],
      fileStates: {},
      selectedFiles: [],
      fileFilters: {},
      lastUpdatedAt: new Date().toISOString(),
    };
  }

  private normalizeProjectPath(projectPath: string): string {
    const trimmed = projectPath.trim();
    if (!trimmed) {
      return projectPath;
    }

    let normalized = path.normalize(trimmed);
    if (process.platform === 'win32') {
      normalized = normalized.replace(/\//g, '\\');
      if (/^[a-z]:$/i.test(normalized)) {
        normalized += '\\';
      }
      return normalized.charAt(0).toUpperCase() + normalized.slice(1);
    }

    normalized = normalized.replace(/\\/g, '/');
    if (normalized.length > 1 && normalized.endsWith('/')) {
      normalized = normalized.replace(/\/+$/g, '');
    }
    return normalized;
  }

  private enqueueReconcile(reason: ProjectStateUpdateReason, changedPaths?: string[]): Promise<void> {
    this.reconcileQueue = this.reconcileQueue.then(async () => {
      try {
        await this.performReconcile(reason, changedPaths);
      } catch (error) {
        console.error('[ProjectState] Reconciliation failed:', error);
      }
    });
    return this.reconcileQueue;
  }

  private async performReconcile(
    reason: ProjectStateUpdateReason,
    changedPaths?: string[]
  ): Promise<void> {
    const projectPath = this.state.projectPath;
    if (!projectPath) {
      this.persistState();
      return;
    }

    const freshTree = await this.fileSystemService.buildFileTree(projectPath);
    const snapshots = await this.collectSnapshots(projectPath, freshTree);

    const added: string[] = [];
    const modified: string[] = [];
    for (const [filePath, hash] of snapshots.hashes.entries()) {
      const previous = this.fileHashes.get(filePath);
      if (!previous) {
        added.push(filePath);
      } else if (previous !== hash) {
        modified.push(filePath);
      }
    }

    const removed: string[] = [];
    for (const previousPath of this.fileHashes.keys()) {
      if (!snapshots.hashes.has(previousPath)) {
        removed.push(previousPath);
      }
    }

    const metadataMap = this.buildMetadataMap(this.state.fileTree);
    const nextTree = this.applyFileDataToTree(freshTree, snapshots.tokens, metadataMap);

    const templateDefault = await this.getDefaultTemplateName();
    const nextStates: Record<string, FileState> = {};
    for (const filePath of snapshots.hashes.keys()) {
      const existing = this.state.fileStates[filePath];
      if (!existing) {
        nextStates[filePath] = {
          template: templateDefault,
          synced: false,
        };
      } else if (modified.includes(filePath)) {
        nextStates[filePath] = {
          ...existing,
          synced: false,
        };
      } else {
        nextStates[filePath] = existing;
      }
    }

    const remaining = new Set(snapshots.hashes.keys());
    const nextSelected = this.state.selectedFiles.filter((file) => remaining.has(file));
    const nextFiltersEntries = Object.entries(this.state.fileFilters).filter(([file]) =>
      remaining.has(file)
    );
    const nextFilters: Record<string, Partial<FileFilters>> = {};
    for (const [file, filters] of nextFiltersEntries) {
      nextFilters[file] = filters;
    }

    this.fileHashes = snapshots.hashes;
    this.state = {
      projectPath,
      fileTree: nextTree,
      fileStates: nextStates,
      selectedFiles: nextSelected,
      fileFilters: nextFilters,
      lastUpdatedAt: new Date().toISOString(),
    };

    this.persistState();

    const affected = changedPaths ?? [...new Set([...added, ...modified, ...removed])];
    this.broadcast(reason, affected.length ? affected : undefined);
  }

  private buildMetadataMap(tree: FileTreeNode[]): Map<string, MetadataSnapshot> {
    const map = new Map<string, MetadataSnapshot>();
    const files = getAllFiles(tree);
    for (const file of files) {
      map.set(file.path, {
        metadata: file.metadata,
        tokens: typeof file.tokens === 'number' ? file.tokens : undefined,
      });
    }
    return map;
  }

  private applyFileDataToTree(
    nodes: FileTreeNode[],
    tokens: Map<string, number>,
    metadataMap: Map<string, MetadataSnapshot>
  ): FileTreeNode[] {
    return nodes.map((node) => {
      if (node.type === 'file') {
        const snapshot = metadataMap.get(node.path);
        const metadata = snapshot?.metadata ?? node.metadata ?? DEFAULT_METADATA;
        const tokenCount = tokens.get(node.path) ?? snapshot?.tokens ?? 0;
        return {
          ...node,
          metadata,
          tokens: tokenCount,
        };
      }
      if (node.type === 'folder' && Array.isArray(node.children)) {
        return {
          ...node,
          children: this.applyFileDataToTree(node.children, tokens, metadataMap),
        };
      }
      return node;
    });
  }

  private updateFileNode(
    nodes: FileTreeNode[],
    targetPath: string,
    updater: (file: Extract<FileTreeNode, { type: 'file' }>) => Extract<FileTreeNode, { type: 'file' }>
  ): FileTreeNode[] {
    return nodes.map((node) => {
      if (node.type === 'file') {
        if (node.path === targetPath) {
          return updater(node);
        }
        return node;
      }
      if (node.type === 'folder' && Array.isArray(node.children)) {
        return {
          ...node,
          children: this.updateFileNode(node.children, targetPath, updater),
        };
      }
      return node;
    });
  }

  private async collectSnapshots(
    projectPath: string,
    tree: FileTreeNode[]
  ): Promise<{ hashes: Map<string, string>; tokens: Map<string, number> }> {
    const hashes = new Map<string, string>();
    const tokens = new Map<string, number>();
    const files = getAllFiles(tree);

    for (const file of files) {
      const absolutePath = path.join(projectPath, file.path);
      const snapshot = await this.readFileSnapshot(absolutePath);
      if (!snapshot) {
        continue;
      }
      hashes.set(file.path, snapshot.hash);
      tokens.set(file.path, snapshot.tokens);
    }

    return { hashes, tokens };
  }

  private async readFileSnapshot(absolutePath: string): Promise<FileSnapshot | null> {
    try {
      const content = await fs.readFile(absolutePath, 'utf-8');
      return {
        hash: createHash('sha256').update(content).digest('hex'),
        tokens: countTokens(content),
      };
    } catch (error: any) {
      if (error?.code !== 'ENOENT') {
        console.error('[ProjectState] Failed to read file snapshot:', absolutePath, error);
      }
      return null;
    }
  }

  private persistState(): void {
    const persisted: PersistedProjectState = {
      ...this.state,
      fileHashes: Object.fromEntries(this.fileHashes),
    };
    this.storageService.setCanonicalProjectState(persisted);
  }

  private broadcast(reason: ProjectStateUpdateReason, changedPaths?: string[]): void {
    const payload: ProjectStateBroadcast = {
      reason,
      state: this.getStateSnapshot(),
    };
    if (changedPaths && changedPaths.length > 0) {
      payload.changedPaths = changedPaths;
    }

    for (const listener of this.listeners) {
      try {
        listener(payload);
      } catch (error) {
        console.error('[ProjectState] Listener error:', error);
      }
    }
  }

  private async getDefaultTemplateName(): Promise<string> {
    const templates = await this.templateService.getAll();
    return templates[0]?.name || 'Default Template';
  }
}
