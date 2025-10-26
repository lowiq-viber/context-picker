import React, { useState, useMemo } from 'react';
import { FileText, Search, Check, AlertTriangle } from 'lucide-react';
import type { Template, FileState, FileItem } from '@shared/types';

interface TemplateIndividualTabProps {
  templates: Template[];
  fileStates: Record<string, FileState>;
  allFiles: FileItem[];
  onFileStatesChange: (newFileStates: Record<string, FileState>) => void;
}

/**
 * TemplateIndividualTab - Assign templates to individual files
 * Provides file list with template dropdown for each file
 */
const TemplateIndividualTab: React.FC<TemplateIndividualTabProps> = ({
  templates,
  fileStates,
  allFiles,
  onFileStatesChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [changingFiles, setChangingFiles] = useState<Set<string>>(new Set());
  const [successFiles, setSuccessFiles] = useState<Set<string>>(new Set());

  // Filter files based on search query
  const filteredFiles = useMemo(() => {
    if (!searchQuery.trim()) return allFiles;
    const query = searchQuery.toLowerCase();
    return allFiles.filter((file) => file.path.toLowerCase().includes(query));
  }, [allFiles, searchQuery]);

  const handleTemplateChange = async (filePath: string, templateName: string) => {
    try {
      setChangingFiles((prev) => new Set(prev).add(filePath));

      const updatedFileState = await window.electronAPI.templates.applyToFile(
        filePath,
        templateName
      );

      // Update parent state
      const newFileStates = {
        ...fileStates,
        [filePath]: updatedFileState,
      };
      onFileStatesChange(newFileStates);

      // Show success indicator
      setSuccessFiles((prev) => new Set(prev).add(filePath));
      setTimeout(() => {
        setSuccessFiles((prev) => {
          const next = new Set(prev);
          next.delete(filePath);
          return next;
        });
      }, 2000);
    } catch (error) {
      console.error('Failed to apply template to file:', error);
      alert(`"${filePath}" 파일에 템플릿 적용 중 오류가 발생했습니다.`);
    } finally {
      setChangingFiles((prev) => {
        const next = new Set(prev);
        next.delete(filePath);
        return next;
      });
    }
  };

  if (templates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white border-3 border-black"
           style={{ boxShadow: '6px 6px 0 0 #000000' }}>
        <div className="p-6 bg-retro-darker border-2 border-black mb-4"
             style={{ boxShadow: '4px 4px 0 0 #000000' }}>
          <FileText size={64} className="text-white" />
        </div>
        <p className="text-xl font-bold uppercase text-black tracking-widest mb-2">NO TEMPLATES FOUND</p>
        <p className="text-xs font-bold uppercase text-retro-mid tracking-wider">Navigate to "Create" tab to add new template</p>
      </div>
    );
  }

  if (allFiles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white border-3 border-black"
           style={{ boxShadow: '6px 6px 0 0 #000000' }}>
        <div className="p-6 bg-retro-darker border-2 border-black mb-4"
             style={{ boxShadow: '4px 4px 0 0 #000000' }}>
          <AlertTriangle size={64} className="text-white" />
        </div>
        <p className="text-xl font-bold uppercase text-black tracking-widest mb-2">NO FILES LOADED</p>
        <p className="text-xs font-bold uppercase text-retro-mid tracking-wider">Load project to add files</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search & Stats Bar */}
      <div className="bg-retro-black border-3 border-black p-4 flex items-center gap-4"
           style={{ boxShadow: '4px 4px 0 0 #000000' }}>
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-retro-mid" />
          <input
            type="text"
            placeholder="파일 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border-2 border-white text-sm font-mono bg-white text-black placeholder:text-retro-mid focus:outline-none focus:bg-retro-lightest"
          />
        </div>
        <div className="bg-retro-darker border-2 border-retro-mid px-4 py-2">
          <div className="text-[9px] font-bold uppercase text-retro-lighter tracking-wider">Files Count</div>
          <div className="text-sm font-bold text-white">
            {filteredFiles.length} / {allFiles.length}
          </div>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-white border-2 border-black p-3"
           style={{ boxShadow: '2px 2px 0 0 #000000' }}>
        <p className="text-xs font-bold uppercase text-black tracking-wider">
          ℹ 각 파일에 원하는 템플릿을 지정하세요. 템플릿 변경 시 해당 파일만 동기화 필요 상태가 됩니다.
        </p>
      </div>

      {/* Table */}
      <div className="border-3 border-black overflow-hidden bg-white"
           style={{ boxShadow: '4px 4px 0 0 #000000' }}>
        <div className="max-h-[520px] overflow-y-auto">
          <table className="w-full">
            <thead className="bg-retro-black border-b-3 border-black sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left text-[10px] font-bold uppercase text-white tracking-widest">
                  ▸ 파일 경로
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold uppercase text-white tracking-widest w-72">
                  ▸ 템플릿
                </th>
                <th className="px-4 py-3 text-center text-[10px] font-bold uppercase text-white tracking-widest w-28">
                  ▸ 상태
                </th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {filteredFiles.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Search size={32} className="text-retro-mid" />
                      <p className="text-retro-mid font-bold uppercase text-xs tracking-wider">검색 결과가 없습니다</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredFiles.map((file) => {
                  const fileState = fileStates[file.path];
                  const isChanging = changingFiles.has(file.path);
                  const isSuccess = successFiles.has(file.path);

                  return (
                    <tr
                      key={file.path}
                      className="border-b-2 border-retro-lighter hover:bg-retro-lightest transition-colors"
                    >
                      <td className="px-4 py-3 text-xs text-black font-mono">{file.path}</td>
                      <td className="px-4 py-3">
                        <select
                          value={fileState?.template || ''}
                          onChange={(e) => handleTemplateChange(file.path, e.target.value)}
                          disabled={isChanging}
                          className="w-full px-3 py-2 text-xs font-mono border-2 border-black bg-white text-black focus:outline-none focus:bg-retro-lightest focus:border-retro-darker disabled:bg-retro-lighter disabled:text-retro-mid"
                        >
                          {templates.map((template) => (
                            <option key={template.id} value={template.name}>
                              {template.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {isChanging ? (
                          <div className="inline-block animate-spin h-4 w-4 border-2 border-black border-t-transparent" />
                        ) : isSuccess ? (
                          <Check size={18} className="inline-block text-black" />
                        ) : fileState?.synced ? (
                          <span className="inline-block px-2 py-1 text-[8px] font-bold uppercase bg-retro-darker text-white border-2 border-black">
                            ✓ SYNCED
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-1 text-[8px] font-bold uppercase bg-white text-black border-2 border-black">
                            PENDING
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TemplateIndividualTab;
