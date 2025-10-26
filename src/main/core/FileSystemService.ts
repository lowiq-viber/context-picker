import * as fs from 'fs/promises';
import * as path from 'path';
import { dialog } from 'electron';
import type { FileTreeNode, FileItem } from '../../shared/types';
import { APP_CONFIG } from '../../shared/constants';
import { getAllFiles } from '../../shared/utils';

/**
 * FileSystemService - Single Responsibility: File system operations
 * Handles all file I/O operations following SOLID principles
 */
export class FileSystemService {
  private readonly ignoredDirs: Set<string>;
  private readonly ignoredFiles: Set<string>;
  private readonly textFileExtensions: Set<string>;

  constructor() {
    this.ignoredDirs = new Set(APP_CONFIG.FILE_SYSTEM.IGNORED_DIRS);
    this.ignoredFiles = new Set(APP_CONFIG.FILE_SYSTEM.IGNORED_FILES);
    this.textFileExtensions = new Set(APP_CONFIG.FILE_SYSTEM.TEXT_FILE_EXTENSIONS);
  }

  /**
   * Open directory picker dialog and load project files
   */
  async loadProject(): Promise<{ tree: FileTreeNode[]; projectPath: string } | null> {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      title: 'Select Project Directory',
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    const projectPath = result.filePaths[0];
    const tree = await this.buildFileTree(projectPath);
    return { tree, projectPath };
  }

  /**
   * Build file tree from directory path
   */
  async buildFileTree(dirPath: string, basePath?: string): Promise<FileTreeNode[]> {
    const base = basePath || dirPath;
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    const nodes: FileTreeNode[] = [];

    for (const entry of entries) {
      // Skip ignored files and directories
      if (this.shouldIgnore(entry.name, entry.isDirectory())) {
        continue;
      }

      const fullPath = path.join(dirPath, entry.name);
      const relativePath = path.relative(base, fullPath);

      if (entry.isDirectory()) {
        const children = await this.buildFileTree(fullPath, base);
        if (children.length > 0) {
          nodes.push({
            name: entry.name,
            type: 'folder',
            children,
          });
        }
      } else if (entry.isFile() && this.isTextFile(entry.name)) {
        nodes.push({
          name: entry.name,
          type: 'file',
          path: relativePath.replace(/\\/g, '/'), // Normalize path separators
          content: '',
          tokens: 0,
          metadata: '메타데이터 생성을 위해 동기화가 필요합니다.',
        });
      }
    }

    // Sort: folders first, then files, alphabetically
    return nodes.sort((a, b) => {
      if (a.type === b.type) {
        return a.name.localeCompare(b.name);
      }
      return a.type === 'folder' ? -1 : 1;
    });
  }

  /**
   * Read file content
   */
  async readFile(filePath: string): Promise<string | null> {
    try {
      return await fs.readFile(filePath, 'utf-8');
    } catch (error: any) {
      if (error?.code === 'ENOENT') {
        console.info(`[FileSystem] readFile skipped missing file: ${filePath}`);
        return null;
      }
      throw error;
    }
  }

  /**
   * Write file content
   */
  async writeFile(filePath: string, content: string): Promise<void> {
    await fs.writeFile(filePath, content, 'utf-8');
  }

  /**
   * Check if file/directory should be ignored
   */
  private shouldIgnore(name: string, isDirectory: boolean): boolean {
    if (isDirectory) {
      return this.ignoredDirs.has(name);
    }
    return this.ignoredFiles.has(name);
  }

  /**
   * Check if file is a text file based on extension
   */
  private isTextFile(fileName: string): boolean {
    const ext = path.extname(fileName).toLowerCase();
    return this.textFileExtensions.has(ext);
  }

  /**
   * Get all files from file tree recursively
   */
  getAllFiles(nodes: FileTreeNode[]): FileItem[] {
    return getAllFiles(nodes);
  }
}
