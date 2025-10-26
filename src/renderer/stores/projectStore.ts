import { create } from 'zustand';
import { normalizeProjectPath } from '../utils/project-utils';

interface ProjectState {
  projectPath: string | null;
  isProjectInitialized: boolean;
  setProjectPath: (path: string | null) => void;
  setIsProjectInitialized: (initialized: boolean) => void;
  resetProject: () => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  projectPath: null,
  isProjectInitialized: false,

  setProjectPath: (path) =>
    set({ projectPath: path ? normalizeProjectPath(path) : null }),

  setIsProjectInitialized: (initialized) =>
    set({ isProjectInitialized: initialized }),

  resetProject: () =>
    set({ projectPath: null, isProjectInitialized: false }),
}));
