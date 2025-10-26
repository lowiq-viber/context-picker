import type { FileTreeNode, FileItem } from './types';

/**
 * Count tokens using simple word-based tokenizer
 * Shared across main and renderer processes
 */
export function countTokens(content: string): number {
  if (!content) return 0;
  return content.split(/[\s\n]+/).filter(Boolean).length;
}

/**
 * Get all files from file tree recursively
 * Shared across main and renderer processes
 */
export function getAllFiles(nodes: FileTreeNode[]): FileItem[] {
  const files: FileItem[] = [];

  const traverse = (nodes: FileTreeNode[]) => {
    for (const node of nodes) {
      if (node.type === 'file') {
        files.push(node);
      } else if (node.type === 'folder' && node.children) {
        traverse(node.children);
      }
    }
  };

  traverse(nodes);
  return files;
}
