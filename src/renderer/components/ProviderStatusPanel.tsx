import React, { useEffect, useCallback, useState } from 'react';
import { Settings, MessageSquare, GitBranch, Save, FolderOpen, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';
import { useChatStore, useUIStore } from '../stores';
import { llmService } from '../services/LLMService';

const ProviderStatusPanel: React.FC = () => {
  const {
    providerId,
    providerName,
    chatApiModel,
    syncApiModel,
    chatModelInfo,
    syncModelInfo,
    setProviderInfo,
    setChatApiModel,
    setSyncApiModel,
    setChatModelInfo,
    setSyncModelInfo,
  } = useChatStore();

  const openProviderSettings = useUIStore(s => s.openProviderSettings);
  const openSessionSave = useUIStore(s => s.openSessionSave);
  const openSessionList = useUIStore(s => s.openSessionList);

  const [isExpanded, setIsExpanded] = useState(false);

  const formatTokens = (value?: number) => {
    if (typeof value !== 'number' || Number.isNaN(value) || value <= 0) {
      return 'N/A';
    }
    if (!Number.isFinite(value)) {
      return 'Unlim.';
    }
    if (value >= 1_000_000) {
      return `${(value / 1_000_000).toFixed(1)}M`;
    }
    if (value >= 1_000) {
      return `${(value / 1_000).toFixed(0)}k`;
    }
    return value.toString();
  };

  const handleResetConversation = useCallback(() => {
    const { clearMessages } = useChatStore.getState();
    const { clearAgentLogs } = useUIStore.getState();
    clearMessages();
    clearAgentLogs();
  }, []);

  // Initialize provider info on mount
  useEffect(() => {
    (async () => {
      try {
        const config = await llmService.getConfig();
        const providers = await llmService.getProviders();
        const currentProviderId = config.apiProvider || providers[0]?.id || '';
        const provider = providers.find((p) => p.id === currentProviderId);

        setProviderInfo({
          id: currentProviderId,
          name: provider?.name || 'no provider'
        });

        if (config.apiModelId) {
          setChatApiModel(config.apiModelId);
        }
        if ((config as any).syncApiModel) {
          setSyncApiModel((config as any).syncApiModel);
        }
      } catch (error) {
        console.error('Failed to fetch provider info:', error);
      }
    })();
  }, [setProviderInfo, setChatApiModel, setSyncApiModel]);

  // Load chat model info when provider or model changes
  useEffect(() => {
    if (!providerId || !chatApiModel) {
      setChatModelInfo(null);
      return;
    }

    let isCancelled = false;
    llmService
      .getModelInfo(providerId, chatApiModel)
      .then((info) => {
        if (!isCancelled) {
          setChatModelInfo(info ?? null);
        }
      })
      .catch((error) => {
        console.error('Failed to load chat model info:', error);
        if (!isCancelled) {
          setChatModelInfo(null);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [providerId, chatApiModel, setChatModelInfo]);

  // Load sync model info when provider or model changes
  useEffect(() => {
    if (!providerId || !syncApiModel) {
      setSyncModelInfo(null);
      return;
    }

    let isCancelled = false;
    llmService
      .getModelInfo(providerId, syncApiModel)
      .then((info) => {
        if (!isCancelled) {
          setSyncModelInfo(info ?? null);
        }
      })
      .catch((error) => {
        console.error('Failed to load sync model info:', error);
        if (!isCancelled) {
          setSyncModelInfo(null);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [providerId, syncApiModel, setSyncModelInfo]);

  return (
    <>
      {/* Clean Modern Header */}
      <div className="px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4 flex-1">
          <h3 className="font-bold font-mono uppercase text-base tracking-wider text-white">
            AI CHAT
          </h3>
          <div className="flex items-center gap-2">
            <div className="px-2.5 py-1 bg-retro-darker border border-retro-mid text-retro-lighter text-xs font-mono font-bold">
              {providerName}
            </div>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 hover:bg-retro-darker transition-colors text-retro-lighter rounded"
              title="모델 정보"
            >
              {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={openSessionSave}
            className="p-2 text-retro-lighter hover:bg-retro-darker hover:text-white transition-all rounded"
            title="Save Session"
          >
            <Save size={16} />
          </button>
          <button
            onClick={openSessionList}
            className="p-2 text-retro-lighter hover:bg-retro-darker hover:text-white transition-all rounded"
            title="Load Session"
          >
            <FolderOpen size={16} />
          </button>
          <button
            onClick={handleResetConversation}
            className="p-2 text-retro-lighter hover:bg-retro-darker hover:text-white transition-all rounded"
            title="Reset Conversation"
          >
            <RotateCcw size={16} />
          </button>
          <div className="w-px h-6 bg-retro-mid mx-1"></div>
          <button
            onClick={openProviderSettings}
            className="px-3 py-2 bg-retro-white border-2 border-white text-black text-xs font-mono font-bold uppercase hover:bg-retro-lightest transition-all flex items-center gap-1.5"
            style={{ boxShadow: '2px 2px 0 0 rgba(255,255,255,0.3)' }}
          >
            <Settings size={14} /> 설정
          </button>
        </div>
      </div>

      {/* Expandable Model Info */}
      {isExpanded && (
        <div className="px-5 pb-4 border-t border-retro-darker animate-fade-in bg-retro-black">
          <div className="grid grid-cols-2 gap-3 mt-4">
            {/* Chat Model */}
            <div className="bg-retro-darker border border-retro-mid p-3">
              <div className="flex items-center gap-2 mb-2">
                <MessageSquare size={14} className="text-retro-lighter" />
                <span className="text-retro-lighter font-bold uppercase text-[10px] tracking-wide">Chat Model</span>
              </div>
              <div className="text-xs font-mono font-bold text-white truncate mb-2" title={chatApiModel}>
                {chatApiModel || 'NOT SET'}
              </div>
              {chatApiModel && chatModelInfo && (
                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 bg-retro-mid text-[9px] font-mono font-bold text-white">
                    {formatTokens(chatModelInfo.contextWindow)}
                  </span>
                  {chatModelInfo.supportsImages && (
                    <span className="px-2 py-0.5 bg-retro-white text-[9px] font-mono font-bold text-black">
                      IMG
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Sync Model */}
            <div className="bg-retro-darker border border-retro-mid p-3">
              <div className="flex items-center gap-2 mb-2">
                <GitBranch size={14} className="text-retro-lighter" />
                <span className="text-retro-lighter font-bold uppercase text-[10px] tracking-wide">Sync Model</span>
              </div>
              <div className="text-xs font-mono font-bold text-white truncate mb-2" title={syncApiModel}>
                {syncApiModel || 'NOT SET'}
              </div>
              {syncApiModel && syncModelInfo && (
                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 bg-retro-mid text-[9px] font-mono font-bold text-white">
                    {formatTokens(syncModelInfo.contextWindow)}
                  </span>
                  {syncModelInfo.supportsPromptCache && (
                    <span className="px-2 py-0.5 bg-retro-white text-[9px] font-mono font-bold text-black">
                      Cache
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ProviderStatusPanel;
