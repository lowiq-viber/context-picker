import React, { useState, useCallback } from 'react';
import type {
  PendingFileAnalysisApproval,
} from '@shared/types';
import type { ApiConfiguration } from '@shared/api';
import {
  useChatStore,
  useUIStore,
  useSelectionStore,
} from '../stores';
import ProviderStatusPanel from './ProviderStatusPanel';
import AgentStatusbar from './AgentStatusbar';
import PromptSettings from './PromptSettings';
import MessageList from './MessageList';
import ChatInput from './ChatInput';
import ProviderSettingsModal from './ProviderSettingsModal';
import { llmService } from '../services/LLMService';

const ChatPanel: React.FC = () => {
  const {
    setChatApiModel,
    setSyncApiModel,
    setProviderInfo,
  } = useChatStore();

  const isProviderSettingsOpen = useUIStore(s => s.isProviderSettingsOpen);
  const closeProviderSettings = useUIStore(s => s.closeProviderSettings);
  const setSelectedFilesStore = useSelectionStore(s => s.setSelectedFiles);

  const [pendingAnalysisApproval, setPendingAnalysisApproval] = useState<{
    approval: PendingFileAnalysisApproval;
    suggestedAdds: string[];
    suggestedRemoves: string[];
  } | null>(null);

  const handleSaveProviderConfig = useCallback(
    async (config: ApiConfiguration, models: { chatModelId: string; syncModelId: string }) => {
      const persistedConfig = await llmService.setConfig(config);
      setChatApiModel(models.chatModelId);
      setSyncApiModel(models.syncModelId);

      try {
        const providers = await llmService.getProviders();
        const provider = providers.find((p) => p.id === (persistedConfig.apiProvider || config.apiProvider));
        setProviderInfo({
          id: persistedConfig.apiProvider || '',
          name: provider?.name || 'no provider'
        });
      } catch (error) {
        console.error('Failed to refresh provider metadata:', error);
        setProviderInfo({ id: '', name: 'no provider' });
      }
      return persistedConfig;
    },
    [setChatApiModel, setSyncApiModel, setProviderInfo]
  );

  const selectedFiles = useSelectionStore(s => s.selectedFiles);

  const finalizeAnalysisApproval = useCallback(
    (decision: 'apply' | 'cancel') => {
      if (!pendingAnalysisApproval) {
        return;
      }

      if (decision === 'apply') {
        const withoutRemoved = selectedFiles.filter(
          (file) => !pendingAnalysisApproval.suggestedRemoves.includes(file)
        );
        let next = withoutRemoved;
        for (const file of pendingAnalysisApproval.suggestedAdds) {
          if (!next.includes(file)) {
            next = [...next, file];
          }
        }
        setSelectedFilesStore(next);
      }

      setPendingAnalysisApproval(null);
    },
    [pendingAnalysisApproval, selectedFiles, setSelectedFilesStore]
  );

  const handleApprovalApply = useCallback(
    () => finalizeAnalysisApproval('apply'),
    [finalizeAnalysisApproval]
  );

  const handleApprovalCancel = useCallback(
    () => finalizeAnalysisApproval('cancel'),
    [finalizeAnalysisApproval]
  );

  const handleAnalysisApproval = useCallback(
    (approval: PendingFileAnalysisApproval, suggestedAdds: string[], suggestedRemoves: string[]) => {
      setPendingAnalysisApproval({
        approval,
        suggestedAdds,
        suggestedRemoves,
      });
    },
    []
  );

  return (
    <div className="w-1/3 flex flex-col relative bg-retro-darker border-3 border-black overflow-hidden" style={{ boxShadow: '4px 4px 0 0 #000000' }}>
      {/* Header Section */}
      <div className="border-b-3 border-black bg-retro-black shrink-0">
        <ProviderStatusPanel />
      </div>

      {/* Modal */}
      <ProviderSettingsModal
        isOpen={isProviderSettingsOpen}
        onClose={closeProviderSettings}
        onSaveConfig={handleSaveProviderConfig}
      />

      {/* Agent Status (only shows when active) */}
      <AgentStatusbar />

      {/* Prompt Settings Section */}
      <div className="border-b-3 border-black shrink-0">
        <PromptSettings />
      </div>

      {/* Main Chat Area - Maximum space with visual boundary */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {/* Chat Messages Container */}
        <div className="flex-1 overflow-y-auto px-5 py-4 bg-retro-darker">
          <MessageList
            pendingAnalysisApproval={pendingAnalysisApproval}
            onApprovalApply={handleApprovalApply}
            onApprovalCancel={handleApprovalCancel}
          />
        </div>
      </div>

      {/* Input Area with strong visual separation */}
      <div className="border-t-3 border-black bg-retro-lightest shrink-0">
        <div className="px-5 py-4">
          <ChatInput onAnalysisApproval={handleAnalysisApproval} />
        </div>
      </div>
    </div>
  );
};

export default ChatPanel;
