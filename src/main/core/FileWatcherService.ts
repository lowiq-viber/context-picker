import * as chokidar from 'chokidar';
import * as path from 'path';
import type { FSWatcher } from 'chokidar';
import { APP_CONFIG } from '../../shared/constants';
import type { FileSystemEventPayload, FileSystemChangeType } from '../../shared/types';

type FileWatcherCallback = (payload: FileSystemEventPayload) => void;

/**
 * FileWatcherService - Responsible only for emitting raw file system events.
 * Higher level orchestration (state reconciliation, persistence) is handled by ProjectStateService.
 */
export class FileWatcherService {
  private watcher: FSWatcher | null = null;
  private readonly ignoredDirs: Set<string>;
  private readonly ignoredFiles: Set<string>;
  private readonly textFileExtensions: Set<string>;
  private listeners: Set<FileWatcherCallback> = new Set();
  private rootPath: string | null = null;

  constructor() {
    this.ignoredDirs = new Set(APP_CONFIG.FILE_SYSTEM.IGNORED_DIRS);
    this.ignoredFiles = new Set(APP_CONFIG.FILE_SYSTEM.IGNORED_FILES);
    this.textFileExtensions = new Set(APP_CONFIG.FILE_SYSTEM.TEXT_FILE_EXTENSIONS);
  }

  /**
   * Begin watching the provided directory. Existing watcher will be replaced.
   */
  async startWatching(dirPath: string): Promise<void> {
    await this.stopWatching();

    this.rootPath = dirPath;
    this.watcher = chokidar.watch(dirPath, {
      ignored: (targetPath: string, stats?: any): boolean => {
        const basename = targetPath.split(/[/\\]/).pop() || '';
        if (stats?.isDirectory?.()) {
          return this.ignoredDirs.has(basename);
        }
        if (this.ignoredFiles.has(basename)) {
          return true;
        }
        if (!stats || !stats.isFile?.()) {
          return false;
        }
        const ext = path.extname(basename).toLowerCase();
        return ext ? !this.textFileExtensions.has(ext) : true;
      },
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 120,
        pollInterval: 50,
      },
    });

    this.watcher
      .on('add', (filePath: string) => this.handleEvent('add', filePath))
      .on('change', (filePath: string) => this.handleEvent('change', filePath))
      .on('unlink', (filePath: string) => this.handleEvent('unlink', filePath))
      .on('error', (error: unknown) => {
        console.error('[FileWatcher] Error:', error);
      });

    console.log(`[FileWatcher] Watching directory: ${dirPath}`);
  }

  /**
   * Stop watching and clear listeners.
   */
  async stopWatching(): Promise<void> {
    if (this.watcher) {
      await this.watcher.close();
    }
    this.watcher = null;
    this.rootPath = null;
    console.log('[FileWatcher] Stopped watching directory');
  }

  /**
   * Subscribe to raw file system events. Returns a disposer to remove the listener.
   */
  onEvent(callback: FileWatcherCallback): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  private handleEvent(type: FileSystemChangeType, absolutePath: string): void {
    if (!this.rootPath) {
      return;
    }

    const relativePath = path.relative(this.rootPath, absolutePath);
    if (!relativePath || relativePath.startsWith('..')) {
      return;
    }

    const normalizedPath = relativePath.replace(/\\/g, '/');

    if (!this.shouldEmitForPath(normalizedPath)) {
      return;
    }

    const payload: FileSystemEventPayload = {
      type,
      filePath: normalizedPath,
    };

    for (const listener of this.listeners) {
      try {
        listener(payload);
      } catch (error) {
        console.error('[FileWatcher] Listener error:', error);
      }
    }
  }

  private shouldEmitForPath(relativePath: string): boolean {
    const segments = relativePath.split('/');
    if (segments.some((segment) => this.ignoredDirs.has(segment))) {
      return false;
    }
    const basename = segments[segments.length - 1];
    if (!basename || this.ignoredFiles.has(basename)) {
      return false;
    }
    const ext = path.extname(basename).toLowerCase();
    return ext ? this.textFileExtensions.has(ext) : false;
  }
}
