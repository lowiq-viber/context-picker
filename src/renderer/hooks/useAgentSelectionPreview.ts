import { useCallback, useMemo } from 'react';
import type { FileItem } from '@shared/types';
import {
  useAgentPreviewStore,
  useSelectionStore,
  useFilterStore,
  useFileTreeStore,
} from '../stores';

type PreviewBadge = 'pendingAdd' | 'pendingRemove';

interface PreviewDiffMap {
  status: PreviewBadge;
  file?: FileItem;
}

export const useAgentSelectionPreview = () => {
  const preview = useAgentPreviewStore((state) => state.preview);
  const latestHistory = useAgentPreviewStore((state) => state.latestHistory);
  const latestNotes = useAgentPreviewStore((state) => state.latestNotes);
  const lastUserAction = useAgentPreviewStore((state) => state.lastUserAction);
  const lastUpdatedAt = useAgentPreviewStore((state) => state.lastUpdatedAt);
  const markAccepted = useAgentPreviewStore((state) => state.markAccepted);
  const markDismissed = useAgentPreviewStore((state) => state.markDismissed);

  const files = useFileTreeStore((state) => state.files);
  const fileFilters = useFilterStore((state) => state.fileFilters);
  const setSelectedFiles = useSelectionStore((state) => state.setSelectedFiles);
  const selectedFiles = useSelectionStore((state) => state.selectedFiles);

  const pendingAdds = preview?.pendingAdds ?? [];
  const pendingRemoves = preview?.pendingRemoves ?? [];
  const hasPending =
    Boolean(preview) && (pendingAdds.length > 0 || pendingRemoves.length > 0);

  const pendingAddFiles = useMemo(() => {
    return pendingAdds
      .map((path) => files.get(path))
      .filter((file): file is FileItem => Boolean(file));
  }, [pendingAdds, files]);

  const pendingRemoveSet = useMemo(() => new Set(pendingRemoves), [pendingRemoves]);
  const pendingAddSet = useMemo(() => new Set(pendingAdds), [pendingAdds]);

  const previewDiffMap = useMemo(() => {
    const result = new Map<string, PreviewDiffMap>();
    pendingAdds.forEach((path) => {
      result.set(path, { status: 'pendingAdd', file: files.get(path) });
    });
    pendingRemoves.forEach((path) => {
      result.set(path, { status: 'pendingRemove', file: files.get(path) });
    });
    return result;
  }, [pendingAdds, pendingRemoves, files]);

  const projectedSelection = useMemo(() => {
    if (!preview) {
      return new Set(selectedFiles);
    }
    return new Set(preview.currentSelection);
  }, [preview, selectedFiles]);

  const acceptPreview = useCallback(() => {
    if (!preview) {
      return;
    }

    const currentFiles = new Set<string>(selectedFiles);

    pendingAdds.forEach((path) => {
      const filters = fileFilters[path];
      if (filters?.excludePanel) {
        return;
      }
      if (!files.has(path)) {
        return;
      }
      currentFiles.add(path);
    });

    pendingRemoves.forEach((path) => {
      const filters = fileFilters[path];
      if (filters?.pin) {
        return;
      }
      currentFiles.delete(path);
    });

    setSelectedFiles(Array.from(currentFiles));
    markAccepted();
  }, [preview, pendingAdds, pendingRemoves, fileFilters, files, selectedFiles, setSelectedFiles, markAccepted]);

  const dismissPreview = useCallback(() => {
    markDismissed();
  }, [markDismissed]);

  return {
    hasPending,
    preview,
    pendingAdds,
    pendingRemoves,
    pendingAddFiles,
    pendingAddSet,
    pendingRemoveSet,
    previewDiffMap,
    projectedSelection,
    cycle: preview?.cycle ?? null,
    status: preview?.status ?? 'cleared',
    pendingDiffCount: pendingAdds.length + pendingRemoves.length,
    lastUpdatedAt,
    latestHistory,
    latestNotes,
    lastUserAction,
    acceptPreview,
    dismissPreview,
  };
};
