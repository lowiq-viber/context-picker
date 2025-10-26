import React, { useState, useCallback, useMemo } from 'react';
import { FolderOpen, RefreshCw, Search, ChevronsDown, ChevronsUp, LayoutTemplate, X } from 'lucide-react';
import FileTreeRenderer from './FileTreeRenderer';
import { getAllFolderPaths } from '../utils/file-utils';
import {
  useFileTreeStore,
  useFileStateStore,
  useTemplateStore,
  useFilterStore,
  useUIStore,
  useSelectionStore,
  useChatStore,
} from '../stores';
import { useAppActions } from '../hooks/useAppActions';
import { useSessions } from '../hooks/useSessions';
import { aiService } from '../services/AIService';
import { llmService } from '../services/LLMService';

const FileExplorer: React.FC = () => {
  // Get data from stores
  const fileTree = useFileTreeStore(s => s.tree);
  const filesMap = useFileTreeStore(s => s.files);
  const fileStates = useFileStateStore(s => s.fileStates);

  // Convert Map to Array (memoized)
  const allFiles = useMemo(() => Array.from(filesMap.values()), [filesMap]);
  const updateFileState = useFileStateStore(s => s.updateFileState);
  const templates = useTemplateStore(s => s.templates);
  const fileFilters = useFilterStore(s => s.fileFilters);
  const setFilter = useFilterStore(s => s.setFilter);
  const setIncluded = useFilterStore(s => s.setIncluded);
  const setFolderIncluded = useFilterStore(s => s.setFolderIncluded);
  const selectedFiles = useSelectionStore(s => s.selectedFiles);
  const addFile = useSelectionStore(s => s.addFile);
  const removeFile = useSelectionStore(s => s.removeFile);
  const {
    syncingFiles,
    analyzingFiles,
    isSyncingAll,
    setIsSyncingAll,
    removeSyncingFile,
    setSessionNotice,
    openTemplateModal,
  } = useUIStore();
  const syncApiModel = useChatStore(s => s.syncApiModel);
  const setSyncApiModel = useChatStore(s => s.setSyncApiModel);

  // Hooks for actions
  const {
    saveSession,
    loadSession,
    deleteSession,
    updateSession,
    refreshSessions,
  } = useSessions();
  const { handleLoadProject, handleSyncFile } = useAppActions({
    saveSession,
    loadSession,
    deleteSession,
    updateSession,
    refreshSessions,
    setSessionNotice,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<string[]>(['src']);

  // Handle sync cancellation
  const handleCancelSync = useCallback(async (filePath: string) => {
    // Immediately update UI by removing from syncingFiles
    removeSyncingFile(filePath);

    try {
      // Then send cancellation request to backend
      const cancelled = await aiService.cancelSync(filePath);
      if (cancelled) {
        console.log(`Sync cancelled for: ${filePath}`);
      }
    } catch (error) {
      console.error('Failed to cancel sync:', error);
    }
  }, [removeSyncingFile]);

  // Handle cancel all syncs
  const handleCancelSyncAll = useCallback(async () => {
    // Store current syncing files before clearing
    const filesToCancel = [...syncingFiles];

    // Immediately update UI
    setIsSyncingAll(false);
    filesToCancel.forEach(filePath => removeSyncingFile(filePath));

    try {
      // Then send cancellation requests to backend
      const cancelPromises = filesToCancel.map(filePath =>
        aiService.cancelSync(filePath).catch(() => false)
      );

      const results = await Promise.all(cancelPromises);
      const cancelledCount = results.filter(Boolean).length;

      console.log(`전체 동기화 취소됨 (${cancelledCount}/${filesToCancel.length} 파일)`);
    } catch (error) {
      console.error('Failed to cancel all syncs:', error);
    }
  }, [syncingFiles, setIsSyncingAll, removeSyncingFile]);

  // Get all folder paths for expand/collapse all
  const allFolderPaths = useMemo(() => {
    if (!fileTree || fileTree.length === 0) return [];
    return getAllFolderPaths(fileTree);
  }, [fileTree]);

  const handleSyncAll = useCallback(async () => {
    const config = await llmService.getConfig();
    let syncRequestDelayMs = 100;
    if (
      config &&
      typeof config.syncRequestDelayMs === 'number' &&
      !Number.isNaN(config.syncRequestDelayMs) &&
      config.syncRequestDelayMs >= 0
    ) {
      syncRequestDelayMs = config.syncRequestDelayMs;
    }

    const unsyncedFiles = Object.entries(fileStates)
      .filter(([path, state]) => !state.synced && !fileFilters[path]?.excludeSync)
      .map(([path]) => path);
    const totalUnsynced = unsyncedFiles.length;
    let processedCount = 0;

    setIsSyncingAll(true);
    try {
      for (const filePath of unsyncedFiles) {
        const success = await handleSyncFile(filePath);
        processedCount += 1;
        if (!success) {
          console.log('Sync all operation was stopped due to cancellation or an error.');
          break;
        }
        if (processedCount < totalUnsynced && syncRequestDelayMs > 0) {
          await new Promise(resolve => setTimeout(resolve, syncRequestDelayMs));
        }
      }
    } finally {
      setIsSyncingAll(false);
    }
  }, [fileStates, fileFilters, handleSyncFile, setIsSyncingAll]);

  const handleExpandAll = useCallback(() => {
    setExpandedFolders(allFolderPaths);
  }, [allFolderPaths]);

  const handleCollapseAll = useCallback(() => {
    setExpandedFolders([]);
  }, []);

  const excludedCount = Object.keys(fileStates).filter(path => fileFilters[path]?.excludeSync).length;
  const syncCount = Object.entries(fileStates)
    .filter(([path, state]) => state.synced && !fileFilters[path]?.excludeSync).length;
  const totalCount = Object.keys(fileStates).length - excludedCount;

  return (
    <div className="w-1/3 retro-panel overflow-hidden flex flex-col">
      <div className="p-4 border-b-3 border-black bg-retro-lightest shrink-0 space-y-4">
        <h2 className="font-bold font-mono uppercase text-center text-lg tracking-wider text-black">
          ┌─ Codebase Explorer ─┐
        </h2>

        <div className="flex gap-2 text-xs font-mono">
          <div className="flex-1 retro-panel-dark p-2 border-2 border-black">
            <div className="text-retro-lighter font-bold uppercase text-[10px]">Files</div>
            <div className="font-bold text-retro-white text-lg">{allFiles.length}</div>
          </div>
          <div className="flex-1 retro-panel-dark p-2 border-2 border-black">
            <div className="text-retro-lighter font-bold uppercase text-[10px]">Sync</div>
            <div className="font-bold text-retro-white text-lg">
              {syncCount}/{totalCount}
              {excludedCount > 0 && (
                <span className="text-xs text-retro-mid ml-1">(-{excludedCount})</span>
              )}
            </div>
          </div>
          <div className="flex-1 retro-panel-dark p-2 border-2 border-black">
            <div className="text-retro-lighter font-bold uppercase text-[10px]">Token</div>
            <div className="font-bold text-retro-white text-lg">
              {(allFiles.reduce((sum, f) => sum + f.tokens, 0) / 1000).toFixed(1)}K
            </div>
          </div>
        </div>

        {/* Sync All Button */}
        {!isSyncingAll ? (
          <button
            onClick={handleSyncAll}
            className="w-full px-4 py-2.5 bg-retro-white border-2 border-black text-black font-mono font-bold uppercase text-sm hover:bg-retro-lightest transition-all flex items-center justify-center gap-2"
            style={{ boxShadow: '3px 3px 0 0 #000000' }}
          >
            <RefreshCw size={16} />
            Sync All Files
          </button>
        ) : (
          <button
            onClick={handleCancelSyncAll}
            className="w-full px-4 py-2.5 bg-red-600 border-2 border-black text-white font-mono font-bold uppercase text-sm hover:bg-red-700 transition-all flex items-center justify-center gap-2"
            style={{ boxShadow: '3px 3px 0 0 #000000' }}
          >
            <X size={16} />
            동기화 취소
          </button>
        )}

        <div className="flex items-center justify-between gap-2 text-xs font-mono">
          <label className="font-bold uppercase text-[10px] text-black">Model:</label>
          <select
            value={syncApiModel}
            onChange={(e) => setSyncApiModel(e.target.value)}
            className="flex-1 text-xs font-mono border-2 border-black px-2 py-1 bg-retro-white text-black focus:outline-none focus:bg-retro-lightest"
          >
            <option value="gemini-flash-latest">gemini-flash-latest</option>
            <option value="gemini-2.5-pro">gemini-2.5-pro</option>
          </select>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleLoadProject}
            className="flex-1 px-3 py-2 bg-retro-black border-2 border-black text-retro-white text-xs font-mono font-bold uppercase tracking-wide hover:bg-retro-darker transition-all flex items-center justify-center gap-2"
            style={{ boxShadow: '3px 3px 0 0 #000000' }}
          >
            <FolderOpen size={14} /> Load
          </button>
          <button
            onClick={openTemplateModal}
            className="flex-1 px-3 py-2 bg-retro-white border-2 border-black text-black text-xs font-mono font-bold uppercase tracking-wide hover:bg-retro-lightest transition-all flex items-center justify-center gap-2"
            style={{ boxShadow: '3px 3px 0 0 #000000' }}
            title="템플릿 관리"
          >
            <LayoutTemplate size={14} /> Templates
          </button>
        </div>

        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-retro-mid" />
          <input
            type="text"
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border-2 border-black text-xs font-mono bg-retro-white text-black placeholder:text-retro-mid focus:bg-retro-lightest focus:outline-none"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleExpandAll}
            className="flex-1 px-2 py-1 bg-retro-white hover:bg-retro-lightest border-2 border-black text-black text-xs font-mono font-bold uppercase transition-all flex items-center justify-center gap-1"
            style={{ boxShadow: '2px 2px 0 0 #000000' }}
            title="모든 폴더 펼치기"
          >
            <ChevronsDown size={12} />
            Expand
          </button>
          <button
            onClick={handleCollapseAll}
            className="flex-1 px-2 py-1 bg-retro-white hover:bg-retro-lightest border-2 border-black text-black text-xs font-mono font-bold uppercase transition-all flex items-center justify-center gap-1"
            style={{ boxShadow: '2px 2px 0 0 #000000' }}
            title="모든 폴더 접기"
          >
            <ChevronsUp size={12} />
            Collapse
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-retro-darker">
        <FileTreeRenderer
          nodes={fileTree}
          expandedFolders={expandedFolders}
          setExpandedFolders={setExpandedFolders}
          fileStates={fileStates}
          templates={templates}
          fileFilters={fileFilters}
          syncingFiles={syncingFiles}
          analysisStatus={analyzingFiles}
          selectedFiles={selectedFiles}
          onSyncFile={handleSyncFile}
          onCancelSync={handleCancelSync}
          onTemplateChange={(path, template) => updateFileState(path, { template, synced: false })}
          onSelectFile={addFile}
          onRemoveFile={removeFile}
          onFilterChange={setFilter}
          onIncludeChange={setIncluded}
          onFolderIncludeChange={setFolderIncluded}
          searchQuery={searchQuery}
        />
      </div>
    </div>
  );
};

export default FileExplorer;
