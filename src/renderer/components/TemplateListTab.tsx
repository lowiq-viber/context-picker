import React, { useState } from 'react';
import { Trash2, FileText, AlertCircle } from 'lucide-react';
import type { Template } from '@shared/types';
import { useUIStore } from '../stores';

interface TemplateListTabProps {
  templates: Template[];
  onTemplatesChange: () => void;
}

/**
 * TemplateListTab - Display and manage existing templates
 * Allows viewing template details and deleting templates
 */
const TemplateListTab: React.FC<TemplateListTabProps> = ({ templates, onTemplatesChange }) => {
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const handleDelete = async (id: number, name: string) => {
    const { showConfirm, showAlert } = useUIStore.getState();
    
    showConfirm(
      `"${name}" 템플릿을 삭제하시겠습니까?\n이 템플릿을 사용 중인 파일은 영향을 받을 수 있습니다.`,
      async () => {
        try {
          setDeletingId(id);
          const success = await window.electronAPI.templates.delete(id);

          if (success) {
            onTemplatesChange();
          } else {
            showAlert('템플릿 삭제에 실패했습니다.');
          }
        } catch (error) {
          console.error('Failed to delete template:', error);
          showAlert('템플릿 삭제 중 오류가 발생했습니다.');
        } finally {
          setDeletingId(null);
        }
      }
    );
  };

  const toggleExpand = (id: number) => {
    setExpandedId(expandedId === id ? null : id);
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

  return (
    <div className="space-y-4">
      {/* Info Banner */}
      <div className="bg-retro-black border-3 border-black p-4"
           style={{ boxShadow: '4px 4px 0 0 #000000' }}>
        <div className="flex items-center gap-3">
          <AlertCircle size={24} className="text-white flex-shrink-0" />
          <div>
            <p className="text-sm font-bold uppercase text-white tracking-wider">
              TEMPLATE DATABASE
            </p>
            <p className="text-[10px] font-bold uppercase text-retro-lighter tracking-wider mt-1">
              Total: {templates.length} Templates · Click cards to expand/collapse
            </p>
          </div>
        </div>
      </div>

      {/* Template Cards */}
      <div className="space-y-3">
        {templates.map((template) => (
          <div
            key={template.id}
            className="border-3 border-black bg-white overflow-hidden"
            style={{ boxShadow: '5px 5px 0 0 #000000' }}
          >
            {/* Card Header */}
            <div
              onClick={() => toggleExpand(template.id)}
              className="p-4 bg-retro-white hover:bg-retro-lightest cursor-pointer border-b-2 border-black flex items-center justify-between transition-colors"
            >
              <div className="flex-1 min-w-0 mr-4">
                <div className="flex items-center gap-2 mb-2">
                  <FileText size={16} className="text-black flex-shrink-0" />
                  <h3 className="font-bold text-black text-sm uppercase tracking-wider">{template.name}</h3>
                  <span className="px-2 py-0.5 bg-retro-darker text-white text-[8px] font-bold uppercase border border-black">
                    ID:{template.id}
                  </span>
                </div>
                <p className="text-xs text-black font-mono">{template.description}</p>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(template.id, template.name);
                }}
                disabled={deletingId === template.id}
                className="p-2.5 bg-retro-black border-2 border-black text-white hover:bg-retro-darker transition-all disabled:bg-retro-mid flex-shrink-0"
                style={{ boxShadow: '3px 3px 0 0 #000000' }}
                title="Delete Template"
                aria-label={`Delete ${template.name}`}
              >
                {deletingId === template.id ? (
                  <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent" />
                ) : (
                  <Trash2 size={18} />
                )}
              </button>
            </div>

            {/* Expanded Content */}
            {expandedId === template.id && (
              <div className="bg-retro-darker">
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="h-0.5 flex-1 bg-retro-mid"></div>
                    <h4 className="font-bold text-white text-[10px] uppercase tracking-widest">PROMPT CONTENT</h4>
                    <div className="h-0.5 flex-1 bg-retro-mid"></div>
                  </div>
                  <pre className="text-xs text-white bg-retro-black p-4 border-2 border-retro-mid whitespace-pre-wrap font-mono leading-relaxed">
                    {template.prompt}
                  </pre>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default TemplateListTab;
