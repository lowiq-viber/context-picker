import { create } from 'zustand';
import type { FileState } from '@shared/types';

interface FileStateStoreState {
  fileStates: Record<string, FileState>;
  setFileState: (path: string, state: FileState) => void;
  setFileStates: (
    states: Record<string, FileState> | ((prev: Record<string, FileState>) => Record<string, FileState>)
  ) => void;
  updateFileState: (path: string, updates: Partial<FileState>) => void;
  removeFileState: (path: string) => void;
  removeFileStates: (paths: string[]) => void;
  resetFileStates: () => void;
}

export const useFileStateStore = create<FileStateStoreState>((set, get) => ({
  fileStates: {},

  setFileState: (path, state) => {
    set((prev) => ({
      fileStates: { ...prev.fileStates, [path]: state },
    }));
  },

  setFileStates: (statesOrUpdater) => {
    set((state) => ({
      fileStates:
        typeof statesOrUpdater === 'function'
          ? statesOrUpdater(state.fileStates)
          : statesOrUpdater,
    }));
  },

  updateFileState: (path, updates) => {
    set((prev) => ({
      fileStates: {
        ...prev.fileStates,
        [path]: { ...prev.fileStates[path], ...updates },
      },
    }));
  },

  removeFileState: (path) => {
    get().removeFileStates([path]);
  },

  removeFileStates: (paths) => {
    if (paths.length === 0) return;

    set((prev) => {
      const nextStates = { ...prev.fileStates };
      let changed = false;
      for (const path of paths) {
        if (Object.prototype.hasOwnProperty.call(nextStates, path)) {
          delete nextStates[path];
          changed = true;
        }
      }
      return changed ? { fileStates: nextStates } : prev;
    });
  },

  resetFileStates: () => {
    set({ fileStates: {} });
  },
}));
