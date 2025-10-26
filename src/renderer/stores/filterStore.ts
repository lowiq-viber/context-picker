import { create } from 'zustand';
import type { FileFilters } from '@shared/types';

interface FilterState {
  fileFilters: Record<string, Partial<FileFilters>>;
  setFilter: (path: string, filterType: keyof FileFilters, value: boolean) => void;
  setIncluded: (path: string, included: boolean) => void;
  setFolderIncluded: (filePaths: string[], included: boolean) => void;
  setFileFilters: (filters: Record<string, Partial<FileFilters>>) => void;
  clearFilters: () => void;
}

export const useFilterStore = create<FilterState>((set) => ({
  fileFilters: {},

  setFilter: (path, filterType, value) =>
    set((state) => {
      const currentFilters = state.fileFilters[path] || {};
      const next: Partial<FileFilters> = { ...currentFilters, [filterType]: value };
      const updated = { ...state.fileFilters, [path]: next };

      // Backend에 동기화 (영속성 보장)
      window.electronAPI.project.setFileFilters(updated).catch(console.error);

      return { fileFilters: updated };
    }),

  setIncluded: (path, included) =>
    set((state) => {
      const currentFilters = state.fileFilters[path] || {};
      const next: Partial<FileFilters> = {
        ...currentFilters,
        excludeLLM: !included,
        excludeSync: !included,
      };
      const updated = { ...state.fileFilters, [path]: next };

      // Backend에 동기화 (영속성 보장)
      window.electronAPI.project.setFileFilters(updated).catch(console.error);

      return { fileFilters: updated };
    }),

  setFolderIncluded: (filePaths, included) =>
    set((state) => {
      const updated = { ...state.fileFilters };
      for (const path of filePaths) {
        const current = updated[path] || {};
        updated[path] = {
          ...current,
          excludeLLM: !included,
          excludeSync: !included,
        };
      }

      // Backend에 동기화 (영속성 보장)
      window.electronAPI.project.setFileFilters(updated).catch(console.error);

      return { fileFilters: updated };
    }),

  setFileFilters: (filters) => set({ fileFilters: filters }),

  clearFilters: () => set({ fileFilters: {} }),
}));
