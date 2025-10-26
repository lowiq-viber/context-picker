import { create } from 'zustand';

const normalizePath = (path: string) => path.replace(/\\/g, '/');

const syncWithMain = (files: string[]) => {
  if (typeof window !== 'undefined' && window.electronAPI?.project) {
    window.electronAPI.project.setSelectedFiles(files).catch((error) => {
      console.error('Failed to sync selected files with main process:', error);
    });
  }
};

interface SelectionState {
  selectedFiles: string[];
  addFile: (path: string) => void;
  removeFile: (path: string) => void;
  removeFiles: (paths: string[]) => void;
  setSelectedFiles: (paths: string[]) => void;
  hydrateSelectedFiles: (paths: string[]) => void;
  toggleFile: (path: string) => void;
  clearSelection: () => void;
}

export const useSelectionStore = create<SelectionState>((set, get) => ({
  selectedFiles: [],

  addFile: (path) => {
    const normalized = normalizePath(path);
    set((state) => {
      if (state.selectedFiles.includes(normalized)) {
        return state;
      }
      const next = [...state.selectedFiles, normalized];
      syncWithMain(next);
      return { selectedFiles: next };
    });
  },

  removeFile: (path) => {
    const normalized = normalizePath(path);
    set((state) => {
      const next = state.selectedFiles.filter((p) => p !== normalized);
      syncWithMain(next);
      return { selectedFiles: next };
    });
  },

  removeFiles: (paths) => {
    if (paths.length === 0) return;
    const removals = new Set(paths.map(normalizePath));
    set((state) => {
      const next = state.selectedFiles.filter((p) => !removals.has(p));
      syncWithMain(next);
      return { selectedFiles: next };
    });
  },

  setSelectedFiles: (paths) => {
    const normalized = Array.from(new Set(paths.map(normalizePath)));
    set({ selectedFiles: normalized });
    syncWithMain(normalized);
  },

  hydrateSelectedFiles: (paths) => {
    const normalized = Array.from(new Set(paths.map(normalizePath)));
    set({ selectedFiles: normalized });
  },

  toggleFile: (path) => {
    const normalized = normalizePath(path);
    const state = get();
    if (state.selectedFiles.includes(normalized)) {
      state.removeFile(normalized);
    } else {
      state.addFile(normalized);
    }
  },

  clearSelection: () => {
    set({ selectedFiles: [] });
    syncWithMain([]);
  },
}));
