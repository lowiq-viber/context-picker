import React, { useMemo, useState } from 'react';
import {
  Folder,
  File,
  ChevronRight,
  ChevronDown,
  RefreshCw,
  Check,
  AlertCircle,
  Info,
  Loader2,
  CheckCircle2,
  XCircle,
  X,
} from 'lucide-react';
import type { FileTreeNode, FileState, Template, FileFilters, FileAnalysisResult } from '@shared/types';
import { useAgentSelectionPreview } from '../hooks/useAgentSelectionPreview';

// Helper function to recursively get all file paths in a folder
const getAllFilePaths = (nodes: FileTreeNode[]): string[] => {
  const paths: string[] = [];
  for (const node of nodes) {
    if (node.type === 'file') {
      paths.push(node.path);
    } else if (node.type === 'folder') {
      paths.push(...getAllFilePaths(node.children));
    }
  }
  return paths;
};

// Calculate folder checkbox state (checked/indeterminate/unchecked)
const getFolderCheckState = (
  folderChildren: FileTreeNode[],
  fileFilters: Record<string, Partial<FileFilters>>
): { checked: boolean; indeterminate: boolean } => {
  const filePaths = getAllFilePaths(folderChildren);

  if (filePaths.length === 0) {
    return { checked: true, indeterminate: false };
  }

  const includedCount = filePaths.filter((path) => {
    const filters = fileFilters[path] || {};
    return !filters.excludeLLM && !filters.excludeSync;
  }).length;

  if (includedCount === filePaths.length) {
    return { checked: true, indeterminate: false };
  } else if (includedCount === 0) {
    return { checked: false, indeterminate: false };
  } else {
    return { checked: false, indeterminate: true };
  }
};

interface FileTreeRendererProps {
  nodes: FileTreeNode[];
  expandedFolders: string[];
  setExpandedFolders: React.Dispatch<React.SetStateAction<string[]>>;
  fileStates: Record<string, FileState>;
  templates: Template[];
  fileFilters: Record<string, Partial<FileFilters>>;
  syncingFiles: string[];
  analysisStatus: Record<string, { status: 'analyzing' | 'completed'; result?: FileAnalysisResult }>;
  selectedFiles: string[];
  onSyncFile: (filePath: string) => Promise<boolean>;
  onCancelSync: (filePath: string) => void;
  onTemplateChange: (filePath: string, template: string) => void;
  onSelectFile: (filePath: string) => void;
  onRemoveFile: (filePath: string) => void;
  onFilterChange: (filePath: string, filterType: keyof FileFilters, value: boolean) => void;
  onIncludeChange: (filePath: string, included: boolean) => void;
  onFolderIncludeChange: (filePaths: string[], included: boolean) => void;
  searchQuery?: string;
}

const FileTreeRenderer: React.FC<FileTreeRendererProps> = ({
  nodes,
  expandedFolders,
  setExpandedFolders,
  fileStates,
  templates,
  fileFilters,
  syncingFiles,
  analysisStatus,
  selectedFiles,
  onSyncFile,
  onCancelSync,
  onTemplateChange,
  onSelectFile,
  onRemoveFile,
  onFilterChange,
  onIncludeChange,
  onFolderIncludeChange,
  searchQuery = '',
}) => {
  // Track which files have metadata expanded
  const [expandedMetadata, setExpandedMetadata] = useState<Set<string>>(new Set());
  const { pendingAddSet, pendingRemoveSet } = useAgentSelectionPreview();

  const toggleMetadata = (filePath: string) => {
    setExpandedMetadata((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(filePath)) {
        newSet.delete(filePath);
      } else {
        newSet.add(filePath);
      }
      return newSet;
    });
  };

  const filteredNodes = useMemo(() => {
    if (!searchQuery.trim()) return nodes;

    const query = searchQuery.toLowerCase();
    const filter = (nodes: FileTreeNode[]): FileTreeNode[] => {
      const result: FileTreeNode[] = [];
      for (const node of nodes) {
        if (node.type === 'file' && node.name.toLowerCase().includes(query)) {
          result.push(node);
        } else if (node.type === 'folder') {
          const children = filter(node.children);
          if (children.length > 0) {
            result.push({ ...node, children });
          }
        }
      }
      return result;
    };

    return filter(nodes);
  }, [nodes, searchQuery]);

  const renderTree = (items: FileTreeNode[], parentPath = ''): React.ReactNode => {
    return items.map((item) => {
      const fullPath = parentPath ? `${parentPath}/${item.name}` : item.name;

      if (item.type === 'folder') {
        const isExpanded = expandedFolders.includes(fullPath);
        const folderCheckState = getFolderCheckState(item.children, fileFilters);

        const handleFolderCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
          e.stopPropagation(); // Prevent folder expansion when clicking checkbox
          const filePaths = getAllFilePaths(item.children);
          onFolderIncludeChange(filePaths, e.target.checked);
        };

        return (
          <div key={fullPath} className="mb-1.5">
            <div
              className="flex items-center gap-2 p-1.5 bg-retro-lighter border-2 border-black hover:bg-retro-light transition-colors font-mono"
              style={{ boxShadow: '2px 2px 0 0 #000000' }}
            >
              <div
                className="flex items-center gap-2 flex-1 cursor-pointer"
                onClick={() =>
                  setExpandedFolders((prev) =>
                    prev.includes(fullPath) ? prev.filter((f) => f !== fullPath) : [...prev, fullPath]
                  )
                }
              >
                {isExpanded ? <ChevronDown size={14} className="text-black" /> : <ChevronRight size={14} className="text-black" />}
                <Folder size={14} className="text-black" />
                <span className="text-sm font-bold text-black">{item.name}</span>
              </div>
              <label className="flex items-center gap-1 cursor-pointer text-black px-1.5 py-0.5 border border-black bg-white hover:bg-retro-lightest transition-colors" title="Include all files in folder" onClick={(e) => e.stopPropagation()}>
                <input
                  ref={(el) => {
                    if (el) {
                      el.indeterminate = folderCheckState.indeterminate;
                    }
                  }}
                  type="checkbox"
                  checked={folderCheckState.checked}
                  onChange={handleFolderCheckboxChange}
                  className="w-3 h-3 cursor-pointer"
                />
                <span className="text-[8px] font-bold uppercase">Include</span>
              </label>
            </div>
            {isExpanded && item.children && (
              <div className="ml-5 pl-4 mt-1.5 border-l-3 border-black bg-retro-lightest py-1">
                {renderTree(item.children, fullPath)}
              </div>
            )}
          </div>
        );
      }

      // File node
      const state = fileStates[item.path];
      const isSynced = state?.synced ?? false;
      const isSyncing = syncingFiles.includes(item.path);
      const filters = fileFilters[item.path] || {};
      const isMetadataExpanded = expandedMetadata.has(item.path);
      const isSelected = selectedFiles.includes(item.path);
      const analysis = analysisStatus[item.path];
      const isAnalyzing = analysis?.status === 'analyzing';
      const analysisDecision = analysis?.result?.decision;
      const analysisReason = analysis?.result?.reason;
      const isPendingAdd = pendingAddSet.has(item.path);
      const isPendingRemove = pendingRemoveSet.has(item.path);
      const previewClass = isPendingAdd ? 'agent-pending-add' : isPendingRemove ? 'agent-pending-remove' : '';

      return (
        <div key={item.path} className={`mb-2 border-2 border-black bg-white font-mono ${previewClass}`}
             style={{ boxShadow: '3px 3px 0 0 #000000' }}>

          {/* Header: File name + Status badges */}
          <div className="flex items-center justify-between gap-2 p-2 bg-retro-lightest border-b-2 border-black">
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              <File size={12} className="shrink-0 text-black" />
              <span className="text-[10px] font-bold truncate text-black" title={item.path}>
                {item.path}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {/* Status indicators */}
              {isSelected && (
                <span className="px-1.5 py-0.5 bg-retro-black text-white text-[8px] font-bold uppercase border border-black">
                  ✓ SEL
                </span>
              )}
              {isSynced && (
                <span className="px-1.5 py-0.5 bg-retro-white text-black text-[8px] font-bold uppercase border border-black">
                  ✓ SYNC
                </span>
              )}
            </div>
          </div>

          {/* Main content area */}
          <div className="p-2">
            {/* Meta info badges */}
            <div className="flex items-center gap-1.5 mb-2 flex-wrap">
              {/* Token badge */}
              <div className="flex items-center gap-1 bg-retro-dark text-white px-2 py-1 border border-black">
                <span className="text-[9px] font-bold uppercase">{item.tokens} Tokens</span>
              </div>

              {/* Sync status badge */}
              {!isSynced && (
                <div className="flex items-center gap-1 bg-retro-lightest text-black px-2 py-1 border border-black">
                  <AlertCircle size={9} />
                  <span className="text-[8px] font-bold uppercase">Need Sync</span>
                </div>
              )}

              {/* Analysis status */}
              {isAnalyzing && (
                <div className="flex items-center gap-1 bg-retro-lighter text-black px-2 py-1 border border-black">
                  <Loader2 size={9} className="animate-spin" />
                  <span className="text-[8px] font-bold uppercase">Analyzing</span>
                </div>
              )}
              {analysis?.status === 'completed' && analysisDecision === 'include' && (
                <div className="flex items-center gap-1 bg-retro-white text-black px-2 py-1 border border-black">
                  <CheckCircle2 size={9} />
                  <span className="text-[8px] font-bold uppercase">Include</span>
                </div>
              )}
              {analysis?.status === 'completed' && analysisDecision === 'exclude' && (
                <div className="flex items-center gap-1 bg-retro-lighter text-retro-mid px-2 py-1 border border-black">
                  <XCircle size={9} />
                  <span className="text-[8px] font-bold uppercase">Exclude</span>
                </div>
              )}

              {/* Pending status */}
              {isPendingAdd && (
                <span className="agent-pending-pill agent-pending-pill--add">+Pending</span>
              )}
              {isPendingRemove && (
                <span className="agent-pending-pill agent-pending-pill--remove">-Pending</span>
              )}
            </div>

            {/* Analysis reason */}
            {analysis?.status === 'completed' && analysisReason && (
              <div className="mb-2 bg-retro-lightest border border-black px-2 py-1">
                <div className="text-[8px] font-bold uppercase text-black mb-0.5">Analysis:</div>
                <div className="text-[9px] text-black italic">{analysisReason}</div>
              </div>
            )}

            {/* Controls row */}
            <div className="flex items-center gap-2 mb-2">
              {/* Template selector */}
              <div className="flex-1">
                <select
                  value={state?.template || templates[0]?.name}
                  onChange={(e) => onTemplateChange(item.path, e.target.value)}
                  className="w-full text-[9px] border-2 border-black px-1.5 py-1 bg-white text-black font-bold uppercase"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Include checkbox */}
              <div className="flex items-center text-[9px] font-bold uppercase">
                <label className="flex items-center gap-1 cursor-pointer text-black px-2 py-1 border-2 border-black bg-white hover:bg-retro-lightest transition-colors" title="Include in sync and LLM exploration">
                  <input
                    type="checkbox"
                    checked={!filters.excludeLLM && !filters.excludeSync}
                    onChange={(e) => onIncludeChange(item.path, e.target.checked)}
                    className="w-3.5 h-3.5 cursor-pointer"
                  />
                  <span className="select-none">Include</span>
                </label>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-1.5">
              {isSelected ? (
                <button
                  onClick={() => onRemoveFile(item.path)}
                  className="flex-1 px-2 py-1.5 text-[9px] bg-retro-white border-2 border-black text-black hover:bg-retro-lightest font-bold uppercase"
                  style={{ boxShadow: '2px 2px 0 0 #000000' }}
                >
                  ✓ Added - Click to Remove
                </button>
              ) : (
                <button
                  onClick={() => onSelectFile(item.path)}
                  disabled={filters.excludePanel}
                  className="flex-1 px-2 py-1.5 text-[9px] bg-retro-black border-2 border-black text-white hover:bg-retro-darker font-bold uppercase disabled:bg-retro-mid disabled:text-retro-light"
                  style={{ boxShadow: '2px 2px 0 0 #000000' }}
                >
                  + Add to Selection
                </button>
              )}

              {!isSynced && !isSyncing && (
                <button
                  onClick={() => onSyncFile(item.path)}
                  disabled={filters.excludeSync}
                  className="px-3 py-1.5 text-[9px] bg-retro-mid border-2 border-black text-white hover:bg-retro-mid-dark font-bold uppercase flex items-center gap-1 disabled:bg-retro-light disabled:text-retro-mid"
                  style={{ boxShadow: '2px 2px 0 0 #000000' }}
                  title={filters.excludeSync ? 'Sync excluded' : 'Sync file'}
                >
                  <RefreshCw size={10} />
                  Sync
                </button>
              )}

              {isSyncing && (
                <button
                  onClick={() => onCancelSync(item.path)}
                  className="px-3 py-1.5 text-[9px] bg-red-600 border-2 border-black text-white hover:bg-red-700 font-bold uppercase flex items-center gap-1"
                  style={{ boxShadow: '2px 2px 0 0 #000000' }}
                  title="Cancel sync"
                >
                  <X size={10} />
                  취소
                </button>
              )}

              <button
                onClick={() => toggleMetadata(item.path)}
                className="px-2 py-1.5 border-2 border-black hover:bg-retro-lightest transition-colors bg-white"
                style={{ boxShadow: '2px 2px 0 0 #000000' }}
                title={isMetadataExpanded ? 'Hide metadata' : 'Show metadata'}
              >
                <Info size={12} className={isMetadataExpanded ? 'text-black' : 'text-retro-mid'} />
              </button>
            </div>
          </div>

          {/* Metadata section */}
          {isMetadataExpanded && (
            <div className="p-2 border-t-2 border-black bg-retro-darker">
              <div className="text-[9px] font-bold uppercase text-white mb-1">Metadata:</div>
              <div className="text-[9px] text-white bg-retro-dark p-2 border border-retro-mid whitespace-pre-wrap font-mono">
                {item.metadata}
              </div>
            </div>
          )}
        </div>
      );
    });
  };

  return <>{renderTree(filteredNodes)}</>;
};

export default FileTreeRenderer;
