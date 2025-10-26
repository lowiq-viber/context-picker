import type { FileTreeNode, FileItem, FolderItem } from '@shared/types';
import { countTokens as sharedCountTokens, getAllFiles as sharedGetAllFiles } from '@shared/utils';

/**
 * Re-export shared utilities for convenience
 */
export const countTokens = sharedCountTokens;
export const getAllFiles = sharedGetAllFiles;

export interface FileDataSnapshot {
  metadata?: string;
  tokens?: number;
}

/**
 * Create a lookup map of file path -> metadata/tokens from a persisted tree.
 */
export function extractFileDataMap(nodes: FileTreeNode[]): Record<string, FileDataSnapshot> {
  const dataMap: Record<string, FileDataSnapshot> = {};

  const traverse = (items: FileTreeNode[]) => {
    for (const item of items) {
      if (item.type === 'file') {
        const normalizedPath = item.path.replace(/\\/g, '/');
        const snapshot: FileDataSnapshot = {};
        if (typeof item.metadata === 'string') {
          snapshot.metadata = item.metadata;
        }
        if (typeof item.tokens === 'number') {
          snapshot.tokens = item.tokens;
        }
        if (snapshot.metadata !== undefined || snapshot.tokens !== undefined) {
          dataMap[normalizedPath] = snapshot;
        }
      } else if (item.type === 'folder' && item.children) {
        traverse(item.children);
      }
    }
  };

  traverse(nodes);
  return dataMap;
}

/**
 * Merge metadata/tokens into a fresh file tree using the provided lookup map.
 */
export function mergeFileDataToTree(
  nodes: FileTreeNode[],
  dataMap: Record<string, FileDataSnapshot>
): FileTreeNode[] {
  let hasChanges = false;

  const mergedNodes = nodes.map((node) => {
    if (node.type === 'file') {
      const normalizedPath = node.path.replace(/\\/g, '/');
      const snapshot = dataMap[normalizedPath];
      if (!snapshot) {
        return node;
      }

      let updatedNode = node;
      if (
        snapshot.metadata !== undefined &&
        snapshot.metadata !== node.metadata
      ) {
        updatedNode = { ...updatedNode, metadata: snapshot.metadata };
      }

      if (
        snapshot.tokens !== undefined &&
        snapshot.tokens !== node.tokens
      ) {
        if (updatedNode === node) {
          updatedNode = { ...node, tokens: snapshot.tokens };
        } else {
          updatedNode = { ...updatedNode, tokens: snapshot.tokens };
        }
      }

      if (updatedNode !== node) {
        hasChanges = true;
      }

      return updatedNode;
    }

    if (node.type === 'folder' && node.children) {
      const mergedChildren = mergeFileDataToTree(node.children, dataMap);
      if (mergedChildren !== node.children) {
        hasChanges = true;
        return { ...node, children: mergedChildren };
      }
    }
    return node;
  });

  return hasChanges ? mergedNodes : nodes;
}

/**
 * Update file metadata in tree
 */
export function updateFileMetadata(
  nodes: FileTreeNode[],
  path: string,
  newMetadata: string
): FileTreeNode[] {
  return updateFileNode(nodes, path, (file) => {
    if (file.metadata === newMetadata) {
      return file;
    }
    return { ...file, metadata: newMetadata };
  });
}

/**
 * Apply a transformation to the file node matching the provided path.
 */
export function updateFileNode(
  nodes: FileTreeNode[],
  path: string,
  updater: (file: FileItem) => FileItem
): FileTreeNode[] {
  let hasChanges = false;

  const updatedNodes = nodes.map((node) => {
    if (node.type === 'file') {
      if (node.path === path) {
        const updated = updater(node);
        if (updated !== node) {
          hasChanges = true;
          return updated;
        }
      }
      return node;
    }

    if (node.type === 'folder' && node.children) {
      const updatedChildren = updateFileNode(node.children, path, updater);
      if (updatedChildren !== node.children) {
        hasChanges = true;
        return { ...node, children: updatedChildren };
      }
    }

    return node;
  });

  return hasChanges ? updatedNodes : nodes;
}

/**
 * Add a file node to the tree, creating intermediate folders when required.
 * Returns the original tree reference when no changes are needed.
 */
export function addFileToTree(nodes: FileTreeNode[], newFile: FileItem): FileTreeNode[] {
  const normalizedPath = newFile.path.replace(/\\/g, '/');
  const pathSegments = normalizedPath.split('/').filter(Boolean);
  const fileName = pathSegments.pop();

  if (!fileName) {
    return nodes;
  }

  const ensureSorted = (list: FileTreeNode[]): FileTreeNode[] => {
    return [...list].sort((a, b) => {
      if (a.type === b.type) {
        return a.name.localeCompare(b.name);
      }
      return a.type === 'folder' ? -1 : 1;
    });
  };

  const insert = (
    currentNodes: FileTreeNode[],
    remainingFolders: string[]
  ): { nodes: FileTreeNode[]; changed: boolean } => {
    if (remainingFolders.length === 0) {
      let changed = false;
      const updatedNodes = currentNodes.map((node) => {
        if (node.type === 'file' && node.path.replace(/\\/g, '/') === normalizedPath) {
          changed = true;
          return { ...node, ...newFile, path: normalizedPath };
        }
        return node;
      });

      if (changed) {
        return { nodes: ensureSorted(updatedNodes), changed: true };
      }

      if (updatedNodes.some((node) => node.type === 'file' && node.path === normalizedPath)) {
        return { nodes: ensureSorted(updatedNodes), changed: false };
      }

      return {
        nodes: ensureSorted([...updatedNodes, { ...newFile, path: normalizedPath }]),
        changed: true,
      };
    }

    const [folderName, ...rest] = remainingFolders;
    const existingFolder = currentNodes.find(
      (node): node is FolderItem => node.type === 'folder' && node.name === folderName
    );

    if (existingFolder) {
      const { nodes: updatedChildren, changed } = insert(existingFolder.children, rest);
      if (!changed) {
        return { nodes: currentNodes, changed: false };
      }

      const updatedFolder: FolderItem = {
        ...existingFolder,
        children: updatedChildren,
      };

      const updatedNodes = currentNodes.map((node) =>
        node === existingFolder ? updatedFolder : node
      );

      return { nodes: ensureSorted(updatedNodes), changed: true };
    }

    const { nodes: childNodes } = insert([], rest);
    const newFolder: FolderItem = {
      name: folderName,
      type: 'folder',
      children: childNodes,
    };

    return {
      nodes: ensureSorted([...currentNodes, newFolder]),
      changed: true,
    };
  };

  const { nodes: updatedTree, changed } = insert(nodes, pathSegments);
  return changed ? updatedTree : nodes;
}

/**
 * Remove a file node from the tree. Folders that become empty are pruned.
 * Returns the original tree reference when the target file is not found.
 */
export function removeFileFromTree(nodes: FileTreeNode[], filePath: string): FileTreeNode[] {
  const normalizedPath = filePath.replace(/\\/g, '/');

  const prune = (currentNodes: FileTreeNode[]): { nodes: FileTreeNode[]; changed: boolean } => {
    let changed = false;
    const result: FileTreeNode[] = [];

    for (const node of currentNodes) {
      if (node.type === 'file') {
        if (node.path.replace(/\\/g, '/') === normalizedPath) {
          changed = true;
          continue;
        }
        result.push(node);
        continue;
      }

      const { nodes: updatedChildren, changed: childChanged } = prune(node.children);
      if (childChanged) {
        changed = true;
      }

      if (updatedChildren.length > 0) {
        result.push(
          childChanged
            ? {
                ...node,
                children: updatedChildren,
              }
            : node
        );
      } else if (!childChanged) {
        // The folder was already empty; retain it to avoid unexpected removal.
        result.push(node);
      } else {
        // Folder became empty after removal; omit it from the result.
      }
    }

    return { nodes: result, changed };
  };

  const { nodes: updatedTree, changed } = prune(nodes);
  return changed ? updatedTree : nodes;
}

/**
 * Generate tree map string representation
 */
export function generateTreeMap(nodes: FileTreeNode[], prefix = ''): string {
  let map = '';
  nodes.forEach((node, index) => {
    const isLast = index === nodes.length - 1;
    map += `${prefix}${isLast ? '└── ' : '├── '}${node.name}\n`;
    if (node.type === 'folder' && node.children) {
      map += generateTreeMap(node.children, `${prefix}${isLast ? '    ' : '│   '}`);
    }
  });
  return map;
}

/**
 * Get all folder paths from file tree recursively
 * Used for expanding/collapsing all folders
 */
export function getAllFolderPaths(nodes: FileTreeNode[], parentPath = ''): string[] {
  const paths: string[] = [];

  for (const node of nodes) {
    const fullPath = parentPath ? `${parentPath}/${node.name}` : node.name;

    if (node.type === 'folder') {
      paths.push(fullPath);
      if (node.children) {
        paths.push(...getAllFolderPaths(node.children, fullPath));
      }
    }
  }

  return paths;
}
