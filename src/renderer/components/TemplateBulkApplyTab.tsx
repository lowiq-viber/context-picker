import React, { useState } from 'react';
import { Layers, AlertTriangle, CheckCircle } from 'lucide-react';
import type { Template, FileState, FileItem } from '@shared/types';
import { useUIStore } from '../stores';

interface TemplateBulkApplyTabProps {
  templates: Template[];
  fileStates: Record<string, FileState>;
  allFiles: FileItem[];
  onFileStatesChange: (newFileStates: Record<string, FileState>) => void;
}

/**
 * TemplateBulkApplyTab - Apply a template to all files at once
 * Provides template selection and bulk application functionality
 */
const TemplateBulkApplyTab: React.FC<TemplateBulkApplyTabProps> = ({
  templates,
  fileStates,
  allFiles,
  onFileStatesChange,
}) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const fileCount = allFiles.length;
  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId);

  const handleApply = async () => {
    if (!selectedTemplate) {
      const { showAlert } = useUIStore.getState();
      showAlert('템플릿을 선택하세요.');
      return;
    }

    const { showConfirm, showAlert } = useUIStore.getState();
    
    showConfirm(
      `"${selectedTemplate.name}" 템플릿을 모든 파일(${fileCount}개)에 적용하시겠습니까?\n\n모든 파일이 동기화 필요 상태로 변경됩니다.`,
      async () => {
        try {
          setIsApplying(true);

          // Extract current file paths from allFiles
          const currentFilePaths = allFiles.map(f => f.path);

          const updatedFileStates = await window.electronAPI.templates.applyToAll(
            selectedTemplate.name,
            currentFilePaths
          );

          // Update parent state
          onFileStatesChange(updatedFileStates);

          // Show success message
          setShowSuccess(true);
          setTimeout(() => setShowSuccess(false), 3000);
        } catch (error) {
          console.error('Failed to apply template to all files:', error);
          showAlert('템플릿 적용 중 오류가 발생했습니다.');
        } finally {
          setIsApplying(false);
        }
      }
    );
  };

  if (templates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white border-3 border-black"
           style={{ boxShadow: '6px 6px 0 0 #000000' }}>
        <div className="p-6 bg-retro-darker border-2 border-black mb-4"
             style={{ boxShadow: '4px 4px 0 0 #000000' }}>
          <Layers size={64} className="text-white" />
        </div>
        <p className="text-xl font-bold uppercase text-black tracking-widest mb-2">NO TEMPLATES FOUND</p>
        <p className="text-xs font-bold uppercase text-retro-mid tracking-wider">Navigate to "Create" tab to add new template</p>
      </div>
    );
  }

  if (fileCount === 0) {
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
    <div className="max-w-3xl mx-auto">
      {/* Warning Banner */}
      <div className="mb-6 p-4 bg-retro-black border-3 border-black"
           style={{ boxShadow: '4px 4px 0 0 #000000' }}>
        <div className="flex items-start gap-3">
          <AlertTriangle size={28} className="text-white flex-shrink-0 mt-0.5" />
          <div className="text-xs text-white">
            <p className="font-bold uppercase mb-3 tracking-widest text-sm">⚠ 주의사항 - WARNINGS</p>
            <div className="space-y-2 bg-retro-darker p-3 border-2 border-retro-mid">
              <div className="flex items-start gap-2">
                <span className="text-white mt-0.5">▸</span>
                <span className="text-retro-lighter">모든 파일의 템플릿이 선택한 템플릿으로 변경됩니다</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-white mt-0.5">▸</span>
                <span className="text-retro-lighter">모든 파일이 "동기화 필요" 상태가 됩니다</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-white mt-0.5">▸</span>
                <span className="text-retro-lighter">이전 템플릿 설정은 덮어씌워집니다</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Success Message */}
      {showSuccess && (
        <div className="mb-6 p-4 bg-white border-3 border-black"
             style={{ boxShadow: '4px 4px 0 0 #000000' }}>
          <div className="flex items-center gap-3">
            <CheckCircle size={32} className="text-black flex-shrink-0" />
            <p className="text-black font-bold uppercase text-sm tracking-wider">
              ✓ 템플릿이 모든 파일에 성공적으로 적용되었습니다!
            </p>
          </div>
        </div>
      )}

      {/* Main Form */}
      <div className="bg-white border-3 border-black p-6 space-y-6"
           style={{ boxShadow: '5px 5px 0 0 #000000' }}>

        {/* Section Header */}
        <div className="bg-retro-darker border-b-2 border-black p-3">
          <h3 className="text-sm font-bold uppercase text-white tracking-widest">▸ 적용할 템플릿 선택</h3>
        </div>

        {/* Template Selection */}
        <div className="space-y-3">
          {templates.map((template) => (
            <label
              key={template.id}
              className={`flex items-start p-4 border-2 border-black cursor-pointer transition-all ${
                selectedTemplateId === template.id
                  ? 'bg-retro-lightest'
                  : 'bg-white hover:bg-retro-white'
              }`}
              style={{ boxShadow: '3px 3px 0 0 #000000' }}
            >
              <input
                type="radio"
                name="template"
                value={template.id}
                checked={selectedTemplateId === template.id}
                onChange={() => setSelectedTemplateId(template.id)}
                className="mt-1 mr-3 w-4 h-4"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Layers size={14} className="text-black" />
                  <div className="font-bold uppercase text-black text-sm tracking-wider">{template.name}</div>
                </div>
                <div className="text-xs text-black font-mono">{template.description}</div>
              </div>
            </label>
          ))}
        </div>

        {/* Summary & Apply */}
        <div className="pt-4 border-t-3 border-black bg-retro-lightest p-4">
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-white border-2 border-black p-3">
              <div className="text-[9px] font-bold uppercase text-retro-mid tracking-wider mb-1">대상 파일</div>
              <div className="text-xl font-bold text-black">{fileCount}개</div>
            </div>
            {selectedTemplate && (
              <div className="bg-white border-2 border-black p-3">
                <div className="text-[9px] font-bold uppercase text-retro-mid tracking-wider mb-1">선택된 템플릿</div>
                <div className="text-sm font-bold text-black uppercase truncate">{selectedTemplate.name}</div>
              </div>
            )}
          </div>

          <button
            onClick={handleApply}
            disabled={!selectedTemplate || isApplying}
            className="w-full py-4 bg-retro-black border-3 border-black text-white font-mono font-bold uppercase text-sm hover:bg-retro-darker transition-all disabled:bg-retro-mid disabled:text-retro-lighter flex items-center justify-center gap-2"
            style={{ boxShadow: '4px 4px 0 0 #000000' }}
          >
            {isApplying ? (
              <>
                <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent" />
                적용 중...
              </>
            ) : (
              <>
                <Layers size={20} />
                모든 파일에 적용
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TemplateBulkApplyTab;
