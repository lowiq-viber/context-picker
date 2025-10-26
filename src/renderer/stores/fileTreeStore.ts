import { create } from 'zustand';
import type { FileTreeNode, FileItem } from '@shared/types';
import { removeFileFromTree } from '../utils/file-utils';
import { useFileStateStore } from './fileStateStore';
import { useSelectionStore } from './selectionStore';

interface NormalizedFileData {
  files: Map<string, FileItem>;
  tree: FileTreeNode[];
}

interface FileTreeState extends NormalizedFileData {
  getFile: (path: string) => FileItem | undefined;
  setTree: (tree: FileTreeNode[] | ((prev: FileTreeNode[]) => FileTreeNode[])) => void;
  updateFile: (path: string, updates: Partial<FileItem>) => void;
  addFile: (file: FileItem) => void;
  removeFile: (path: string) => void;
  removeFilesAtomically: (paths: string[]) => void;
  resetFileTree: () => void;
}

function buildFileMap(tree: FileTreeNode[]): Map<string, FileItem> {
  const map = new Map<string, FileItem>();

  const traverse = (nodes: FileTreeNode[]) => {
    for (const node of nodes) {
      if (node.type === 'file') {
        map.set(node.path, node);
      } else if (node.type === 'folder' && node.children) {
        traverse(node.children);
      }
    }
  };

  traverse(tree);
  return map;
}

function updateFileInTree(
  tree: FileTreeNode[],
  path: string,
  updates: Partial<FileItem>
): FileTreeNode[] {
  return tree.map((node) => {
    if (node.type === 'file' && node.path === path) {
      return { ...node, ...updates };
    }
    if (node.type === 'folder' && node.children) {
      return { ...node, children: updateFileInTree(node.children, path, updates) };
    }
    return node;
  });
}

export const useFileTreeStore = create<FileTreeState>((set, get) => ({
  files: new Map(),
  tree: [],

  getFile: (path) => get().files.get(path),

  setTree: (treeOrUpdater) =>
    set((state) => {
      const nextTree =
        typeof treeOrUpdater === 'function' ? treeOrUpdater(state.tree) : treeOrUpdater;
      return {
        tree: nextTree,
        files: buildFileMap(nextTree),
      };
    }),

  updateFile: (path, updates) =>
    set((state) => {
      const file = state.files.get(path);
      if (!file) return state;

      const updatedFile = { ...file, ...updates };
      const nextFiles = new Map(state.files);
      nextFiles.set(path, updatedFile);

      return {
        files: nextFiles,
        tree: updateFileInTree(state.tree, path, updates),
      };
    }),

  addFile: (file) =>
    set((state) => {
      const nextFiles = new Map(state.files);
      nextFiles.set(file.path, file);
      return { files: nextFiles };
    }),

  removeFile: (path) =>
    set((state) => {
      const nextFiles = new Map(state.files);
      nextFiles.delete(path);
      return { files: nextFiles };
    }),

  removeFilesAtomically: (paths) => {
    if (!paths || paths.length === 0) return;

    const normalizedPaths = paths.map((p) => p.replace(/\\/g, '/'));
    const removalSet = new Set(normalizedPaths);
    let treeChanged = false;
    let filesChanged = false;

    set((state) => {
      let nextTree = state.tree;

      for (const target of removalSet) {
        const updatedTree = removeFileFromTree(nextTree, target);
        if (updatedTree !== nextTree) {
          nextTree = updatedTree;
          treeChanged = true;
        }
      }

      let nextFiles = state.files;
      for (const target of removalSet) {
        if (nextFiles.has(target)) {
          if (!filesChanged) {
            nextFiles = new Map(nextFiles);
          }
          nextFiles.delete(target);
          filesChanged = true;
        }
      }

      const partial: Partial<FileTreeState> = {};
      if (treeChanged) {
        partial.tree = nextTree;
      }
      if (filesChanged) {
        partial.files = nextFiles;
      } else if (treeChanged) {
        partial.files = buildFileMap(nextTree);
      }

      return Object.keys(partial).length > 0 ? partial : state;
    });

    if (treeChanged || filesChanged) {
      const fileStateStore = useFileStateStore.getState();
      const selectionStore = useSelectionStore.getState();

      fileStateStore.removeFileStates(normalizedPaths);
      selectionStore.removeFiles(normalizedPaths);
    }
  },

  resetFileTree: () =>
    set({
      files: new Map(),
      tree: [],
    }),
}));
