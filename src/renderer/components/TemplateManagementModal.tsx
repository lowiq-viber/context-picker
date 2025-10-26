import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import type { Template, FileState, FileItem } from '@shared/types';
import TemplateListTab from './TemplateListTab';
import TemplateCreateTab from './TemplateCreateTab';
import TemplateBulkApplyTab from './TemplateBulkApplyTab';
import TemplateIndividualTab from './TemplateIndividualTab';

interface TemplateManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  templates: Template[];
  fileStates: Record<string, FileState>;
  allFiles: FileItem[];
  onTemplatesChange: () => void;
  onFileStatesChange: (newFileStates: Record<string, FileState>) => void;
}

type TabType = 'list' | 'create' | 'bulk' | 'individual';

/**
 * TemplateManagementModal - Main container for template management
 * Provides tabbed interface for CRUD operations and template application
 */
const TemplateManagementModal: React.FC<TemplateManagementModalProps> = ({
  isOpen,
  onClose,
  templates,
  fileStates,
  allFiles,
  onTemplatesChange,
  onFileStatesChange,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('list');

  // Close modal on Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const tabs: { id: TabType; label: string; description: string }[] = [
    { id: 'list', label: 'List', description: 'View & Delete' },
    { id: 'create', label: 'Create', description: 'Add New' },
    { id: 'bulk', label: 'Bulk Apply', description: 'Apply to All' },
    { id: 'individual', label: 'Individual', description: 'Per-File Config' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-retro-darkest bg-opacity-95 p-4">
      <div className="bg-retro-white border-3 border-black w-[92%] max-w-5xl max-h-[88vh] flex flex-col font-mono"
           style={{ boxShadow: '12px 12px 0 0 #000000' }}>

        {/* Header with Stats */}
        <div className="border-b-3 border-black bg-retro-black">
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold uppercase tracking-wider text-white font-retro">
                  ╔═══ TEMPLATE MANAGER ═══╗
                </h2>
                <p className="text-[10px] font-bold uppercase text-retro-lighter mt-1 tracking-widest">
                  ║ CRUD Operations & File Assignment ║
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2.5 bg-retro-white border-2 border-white text-black hover:bg-retro-lightest transition-all"
              style={{ boxShadow: '3px 3px 0 0 #ffffff' }}
              aria-label="Close"
            >
              <X size={22} />
            </button>
          </div>

          {/* Stats Bar */}
          <div className="flex gap-2 px-4 pb-3">
            <div className="flex-1 bg-retro-darker border-2 border-retro-mid p-2">
              <div className="text-[9px] font-bold uppercase text-retro-lighter tracking-wider">Total Templates</div>
              <div className="text-lg font-bold text-white">{templates.length}</div>
            </div>
            <div className="flex-1 bg-retro-darker border-2 border-retro-mid p-2">
              <div className="text-[9px] font-bold uppercase text-retro-lighter tracking-wider">Total Files</div>
              <div className="text-lg font-bold text-white">{allFiles.length}</div>
            </div>
            <div className="flex-1 bg-retro-darker border-2 border-retro-mid p-2">
              <div className="text-[9px] font-bold uppercase text-retro-lighter tracking-wider">Active Tab</div>
              <div className="text-sm font-bold text-white uppercase">{activeTab}</div>
            </div>
          </div>
        </div>

        {/* Tab Navigation - Improved contrast */}
        <div className="flex border-b-3 border-black bg-retro-mid">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 px-4 py-3 text-xs font-bold uppercase transition-all border-r-2 border-black last:border-r-0 ${
                activeTab === tab.id
                  ? 'bg-retro-white text-black'
                  : 'bg-retro-mid text-white hover:bg-retro-mid-dark'
              }`}
              style={activeTab === tab.id ? { boxShadow: 'inset 0 -4px 0 0 #000000' } : {}}
            >
              <div className="tracking-wider">{tab.label}</div>
              <div className={`text-[9px] font-normal mt-0.5 ${
                activeTab === tab.id ? 'text-retro-mid' : 'text-retro-lighter'
              }`}>{tab.description}</div>
            </button>
          ))}
        </div>

        {/* Tab Content with better background */}
        <div className="flex-1 overflow-y-auto p-6 bg-retro-lightest">
          {activeTab === 'list' && (
            <TemplateListTab templates={templates} onTemplatesChange={onTemplatesChange} />
          )}
          {activeTab === 'create' && <TemplateCreateTab onTemplatesChange={onTemplatesChange} />}
          {activeTab === 'bulk' && (
            <TemplateBulkApplyTab
              templates={templates}
              fileStates={fileStates}
              allFiles={allFiles}
              onFileStatesChange={onFileStatesChange}
            />
          )}
          {activeTab === 'individual' && (
            <TemplateIndividualTab
              templates={templates}
              fileStates={fileStates}
              allFiles={allFiles}
              onFileStatesChange={onFileStatesChange}
            />
          )}
        </div>

        {/* Footer with better contrast */}
        <div className="p-3 border-t-3 border-black bg-retro-darkest">
          <div className="flex items-center justify-center gap-2">
            <div className="text-white text-lg">⚠</div>
            <p className="text-[10px] font-bold uppercase text-white tracking-widest">
              CHANGING TEMPLATES REQUIRES FILE SYNC
            </p>
            <div className="text-white text-lg">⚠</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TemplateManagementModal;
