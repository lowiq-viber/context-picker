import { useEffect, useCallback } from 'react';
import type {
  ProjectStateBroadcast,
  FileTreeNode,
  FileState,
  FileFilters,
} from '@shared/types';
import { useProjectStore } from '../stores/projectStore';
import { useFileTreeStore } from '../stores/fileTreeStore';
import { useFileStateStore } from '../stores/fileStateStore';
import { useSelectionStore } from '../stores/selectionStore';
import { useFilterStore } from '../stores/filterStore';

function applyBroadcast(
  payload: ProjectStateBroadcast,
  opts: {
    setProjectPath: (path: string | null) => void;
    setInitialized: (value: boolean) => void;
    setTree: (tree: FileTreeNode[]) => void;
    setFileStates: (states: Record<string, FileState>) => void;
    setSelectedFiles: (files: string[]) => void;
    setFileFilters: (filters: Record<string, Partial<FileFilters>>) => void;
    getCurrentFileFilters: () => Record<string, Partial<FileFilters>>;
  }
): void {
  const { state, reason } = payload;
  opts.setProjectPath(state.projectPath ?? null);
  opts.setTree(state.fileTree ?? []);
  opts.setFileStates(state.fileStates ?? {});
  opts.setSelectedFiles(state.selectedFiles ?? []);

  // fileFilters 업데이트 로직: reason에 따라 다르게 처리
  if (reason === 'manual') {
    // manual 이벤트는 fileFilters를 업데이트하지 않음 (Frontend 상태 유지)
    // 아무것도 하지 않음
  } else if (reason === 'reconcile' || reason === 'initial' || reason === 'filesystem') {
    // Backend와 Frontend 필터 병합 (Frontend 우선)
    const currentFilters = opts.getCurrentFileFilters();
    const mergedFilters = { ...state.fileFilters ?? {} };

    // Frontend 필터 정보를 덮어쓰지 않고 유지
    for (const [path, filters] of Object.entries(currentFilters)) {
      mergedFilters[path] = mergedFilters[path]
        ? { ...mergedFilters[path], ...filters }
        : filters;
    }

    opts.setFileFilters(mergedFilters);
  }

  opts.setInitialized(true);
}

export function useFileWatcher(): void {
  const setProjectPath = useProjectStore((store) => store.setProjectPath);
  const setIsProjectInitialized = useProjectStore((store) => store.setIsProjectInitialized);
  const setTree = useFileTreeStore((store) => store.setTree);
  const setFileStates = useFileStateStore((store) => store.setFileStates);
  const hydrateSelectedFiles = useSelectionStore((store) => store.hydrateSelectedFiles);
  const setFileFilters = useFilterStore((store) => store.setFileFilters);
  const fileFilters = useFilterStore((store) => store.fileFilters);

  const getCurrentFileFilters = useCallback(() => {
    return fileFilters;
  }, [fileFilters]);

  useEffect(() => {
    const handler = (payload: ProjectStateBroadcast) =>
      applyBroadcast(payload, {
        setProjectPath,
        setInitialized: setIsProjectInitialized,
        setTree,
        setFileStates,
        setSelectedFiles: hydrateSelectedFiles,
        setFileFilters,
        getCurrentFileFilters,
      });

    const disposeInitial = window.electronAPI.state.onInitial(handler);
    const disposeUpdate = window.electronAPI.state.onUpdate(handler);

    window.electronAPI.project
      .rendererReady()
      .then(() => window.electronAPI.project.requestState())
      .then((payload) => {
        if (payload) {
          handler(payload);
        }
      })
      .catch((error) => {
        console.error('Failed to initialize project state from main process:', error);
      });

    return () => {
      disposeInitial();
      disposeUpdate();
    };
  }, [
    setProjectPath,
    setIsProjectInitialized,
    setTree,
    setFileStates,
    hydrateSelectedFiles,
    setFileFilters,
    getCurrentFileFilters,
  ]);
}
