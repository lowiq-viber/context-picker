import React, { useEffect, useMemo, useState } from 'react';
import { X, Check, AlertCircle, Copy, Trash2 } from 'lucide-react';
import {
  useFileStateStore,
  useSelectionStore,
  useProjectStore,
  useFileTreeStore,
  useUIStore,
} from '../stores';
import { generateBasicCopy, generateFullStructureCopy } from '../utils/copy-utils';
import { useAgentSelectionPreview } from '../hooks/useAgentSelectionPreview';
import { fileSystemService } from '../services/FileSystemService';

const SelectedFilesPanel: React.FC = () => {
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);

  // Get data from stores
  const fileStates = useFileStateStore(s => s.fileStates);
  const removeFile = useSelectionStore(s => s.removeFile);
  const clearSelection = useSelectionStore(s => s.clearSelection);
  const selectedFilePaths = useSelectionStore(s => s.selectedFiles);
  const filesMap = useFileTreeStore(s => s.files);
  const fileTree = useFileTreeStore(s => s.tree);
  const projectPath = useProjectStore(s => s.projectPath);
  const includeFullStructure = useUIStore(s => s.includeFullStructure);
  const setIncludeFullStructure = useUIStore(s => s.setIncludeFullStructure);

  // Calculate selected files from store
  const selectedFiles = useMemo(
    () => selectedFilePaths.map(path => filesMap.get(path)).filter((file): file is NonNullable<typeof file> => file !== undefined),
    [selectedFilePaths, filesMap]
  );

  const selectedFileTokens = selectedFiles.reduce((sum, file) => sum + file.tokens, 0);
  const {
    pendingAdds,
    previewDiffMap,
    pendingRemoveSet,
  } = useAgentSelectionPreview();

  // Calculate sync status
  const syncStatus = useMemo(() => {
    const syncedCount = selectedFiles.filter(
      (file) => fileStates[file.path]?.synced === true
    ).length;
    const totalCount = selectedFiles.length;
    const percentage = totalCount > 0 ? (syncedCount / totalCount) * 100 : 0;
    return { syncedCount, totalCount, percentage };
  }, [selectedFiles, fileStates]);

  const handleCopy = async () => {
    if (!projectPath) {
      return;
    }

    try {
      const readFile = (path: string) => fileSystemService.readFile(path);

      let clipboardContent: string;

      if (includeFullStructure) {
        // Full structure mode: include all files, with selected ones in detail
        clipboardContent = await generateFullStructureCopy(
          fileTree,
          selectedFiles,
          projectPath,
          readFile
        );
      } else {
        // Basic mode: only selected files
        if (selectedFiles.length === 0) {
          return;
        }
        clipboardContent = await generateBasicCopy(
          selectedFiles,
          projectPath,
          readFile
        );
      }

      await navigator.clipboard.writeText(clipboardContent);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleClearAll = () => {
    if (selectedFiles.length === 0) return;
    setIsClearConfirmOpen(true);
  };

  const confirmClearSelection = () => {
    clearSelection();
    setIsClearConfirmOpen(false);
  };

  const cancelClearSelection = () => {
    setIsClearConfirmOpen(false);
  };

  useEffect(() => {
    if (!isClearConfirmOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        cancelClearSelection();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isClearConfirmOpen]);

  return (
    <div className="w-1/3 retro-panel overflow-hidden flex flex-col relative">
      <div className="p-4 border-b-3 border-black bg-retro-lightest shrink-0">
        <div className="flex items-center gap-2 mb-4">
          <h3 className="font-bold font-mono uppercase text-base flex-1 tracking-wider text-black">
            ┌─ Selected Files ─┐
          </h3>
          <label className="flex items-center gap-1.5 text-xs cursor-pointer font-mono text-black px-2 py-1 bg-retro-white border-2 border-black hover:bg-white transition-all" style={{ boxShadow: '2px 2px 0 0 #000000' }}>
            <input
              type="checkbox"
              checked={includeFullStructure}
              onChange={(e) => setIncludeFullStructure(e.target.checked)}
              className="cursor-pointer w-3.5 h-3.5"
            />
            <span className="font-bold uppercase text-[10px]">Full Struct</span>
          </label>
          <button
            onClick={handleClearAll}
            className="px-3 py-1.5 bg-retro-black border-2 border-black text-white text-xs font-mono font-bold uppercase hover:bg-retro-darker hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0"
            style={{ boxShadow: '3px 3px 0 0 #000000' }}
            disabled={selectedFiles.length === 0}
          >
            <Trash2 size={12} /> Clear
          </button>
          <button
            onClick={handleCopy}
            className="px-3 py-1.5 bg-retro-white border-2 border-black text-black text-xs font-mono font-bold uppercase hover:bg-white hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-1.5"
            style={{ boxShadow: '3px 3px 0 0 #000000' }}
          >
            <Copy size={12} /> Copy
          </button>
        </div>

        {/* Sync status display */}
        <div className="mb-4 retro-panel-dark p-3 border-3 border-black" style={{ boxShadow: '3px 3px 0 0 #000000' }}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono font-bold uppercase text-retro-lighter tracking-wide">Sync Status</span>
            <span className="text-sm font-mono font-bold text-retro-white">
              {syncStatus.syncedCount} / {syncStatus.totalCount}
            </span>
          </div>
          <div className="w-full bg-retro-darker border-2 border-black h-4 relative overflow-hidden">
            <div
              className="bg-gradient-to-r from-retro-white to-retro-lightest h-full transition-all duration-500 ease-out relative"
              style={{ width: `${syncStatus.percentage}%` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer"></div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs font-mono">
          <div className="retro-panel-dark p-3 border-3 border-black" style={{ boxShadow: '3px 3px 0 0 #000000' }}>
            <div className="text-retro-lighter font-bold uppercase text-[10px] tracking-wide mb-1">Files</div>
            <div className="font-bold text-retro-white text-2xl">{selectedFiles.length}</div>
          </div>
          <div className="retro-panel-dark p-3 border-3 border-black" style={{ boxShadow: '3px 3px 0 0 #000000' }}>
            <div className="text-retro-lighter font-bold uppercase text-[10px] tracking-wide mb-1">Tokens</div>
            <div className="font-bold text-retro-white text-2xl">{(selectedFileTokens / 1000).toFixed(1)}K</div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 bg-retro-darker">
        <div className="space-y-3">
          {selectedFiles.map((file) => {
            const isSynced = fileStates[file.path]?.synced ?? false;
            const isPendingRemoval = pendingRemoveSet.has(file.path);

            return (
              <div
                key={file.path}
                className={`flex gap-3 animate-fade-in group ${isPendingRemoval ? 'agent-pending-ghost' : ''}`}
              >
                <div className={`w-20 flex flex-col items-center justify-center retro-panel-dark border-3 border-black py-3 shrink-0 transition-all ${isPendingRemoval ? 'agent-pending-remove' : ''}`}
                     style={{ boxShadow: '3px 3px 0 0 #000000' }}>
                  <div className="font-bold font-mono text-base text-white">{file.tokens}</div>
                  <div className="text-retro-lighter font-mono font-bold text-[9px] uppercase tracking-wider mt-1">Token</div>
                </div>
                <div className={`flex-1 border-3 border-black p-3 bg-retro-white transition-all group-hover:bg-white ${isPendingRemoval ? 'agent-pending-remove' : ''}`}
                     style={{ boxShadow: '3px 3px 0 0 #000000' }}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-xs font-mono font-bold text-black break-all leading-tight">{file.path}</span>
                    <button
                      onClick={() => removeFile(file.path)}
                      className="bg-retro-black border-2 border-black text-white hover:bg-retro-darker p-1.5 shrink-0 transition-all hover:translate-x-0.5 hover:translate-y-0.5"
                      style={{ boxShadow: '2px 2px 0 0 #000000' }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                  <div className={`inline-flex items-center gap-1.5 text-xs font-mono font-bold px-2 py-1 border-2 border-black ${isSynced ? 'bg-retro-black text-white' : 'bg-retro-lightest text-black'}`}
                       style={{ boxShadow: '2px 2px 0 0 #000000' }}>
                    {isSynced ? (
                      <>
                        <Check size={12} />
                        <span className="uppercase text-[10px] tracking-wide">Synced</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle size={12} />
                        <span className="uppercase text-[10px] tracking-wide">Pending</span>
                      </>
                    )}
                  </div>
                  {isPendingRemoval && (
                    <div className="mt-2">
                      <span className="agent-pending-pill agent-pending-pill--remove">제거 예정</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {pendingAdds.length > 0 && (
            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between font-mono px-1">
                <span className="text-sm font-bold uppercase text-retro-lighter tracking-wide">Pending Additions</span>
                <span className="agent-pending-pill agent-pending-pill--add text-xs">+{pendingAdds.length} Files</span>
              </div>
              {pendingAdds.map((path) => {
                const file = previewDiffMap.get(path)?.file;
                const tokenLabel =
                  file && typeof file.tokens === 'number' ? `${file.tokens}` : '—';
                return (
                  <div key={path} className="flex gap-3 agent-pending-ghost">
                    <div className="w-20 flex flex-col items-center justify-center retro-panel-dark border-3 border-black py-3 shrink-0 agent-pending-add"
                         style={{ boxShadow: '3px 3px 0 0 #000000' }}>
                      <div className="font-bold font-mono text-base text-white">{tokenLabel}</div>
                      <div className="text-retro-lighter font-mono font-bold text-[9px] uppercase tracking-wider mt-1">Token</div>
                    </div>
                    <div className="flex-1 border-3 border-dashed border-black p-3 bg-retro-white agent-pending-add"
                         style={{ boxShadow: '3px 3px 0 0 #000000' }}>
                      <div className="flex items-start justify-between mb-2">
                        <span className="text-xs font-mono font-bold text-black break-all leading-tight" title={path}>
                          {path}
                        </span>
                      </div>
                      <span className="agent-pending-pill agent-pending-pill--add">추가 예정</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {isClearConfirmOpen && (
        <div
          className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in"
          onClick={cancelClearSelection}
        >
          <div
            className="retro-panel bg-retro-lightest w-80 border-4 border-black p-6 space-y-4 text-black animate-scale-in"
            style={{ boxShadow: '6px 6px 0 0 #000000' }}
            onClick={(event) => event.stopPropagation()}
          >
            <h4 className="text-base font-mono font-bold uppercase tracking-wide">선택 해제 확인</h4>
            <p className="text-sm font-mono leading-relaxed">
              선택된 모든 파일({selectedFiles.length}개)을 해제할까요? 이 작업은 되돌릴 수 없습니다.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={cancelClearSelection}
                className="px-4 py-2 bg-retro-white border-3 border-black text-xs font-mono font-bold uppercase hover:bg-white hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
                style={{ boxShadow: '3px 3px 0 0 #000000' }}
              >
                취소
              </button>
              <button
                type="button"
                onClick={confirmClearSelection}
                className="px-4 py-2 bg-retro-black border-3 border-black text-xs font-mono font-bold uppercase text-white hover:bg-retro-darker hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
                style={{ boxShadow: '3px 3px 0 0 #000000' }}
              >
                해제
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SelectedFilesPanel;
