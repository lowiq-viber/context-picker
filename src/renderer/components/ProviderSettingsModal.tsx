import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { X, RefreshCw, Settings, MessageSquare, GitBranch, ChevronDown, ChevronUp, Info } from 'lucide-react';
import type { LLMProviderInfo } from '@shared/types';
import type { ApiConfiguration, ModelInfo } from '@shared/api';
import { useChatStore } from '../stores';

interface ProviderSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveConfig?: (
    config: ApiConfiguration,
    models: { chatModelId: string; syncModelId: string },
  ) => Promise<ApiConfiguration | void>;
}

const ProviderSettingsModal: React.FC<ProviderSettingsModalProps> = ({ isOpen, onClose, onSaveConfig }) => {
  const chatApiModel = useChatStore(s => s.chatApiModel);
  const syncApiModel = useChatStore(s => s.syncApiModel);
  const setChatApiModel = useChatStore(s => s.setChatApiModel);
  const setSyncApiModel = useChatStore(s => s.setSyncApiModel);

  const [llmProviders, setLlmProviders] = useState<LLMProviderInfo[]>([]);
  const [llmConfig, setLlmConfig] = useState<ApiConfiguration | null>(null);
  const [selectedProvider, setSelectedProvider] = useState('');
  const [modelOptions, setModelOptions] = useState<Record<string, string[]>>({});
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [llmError, setLlmError] = useState<string | null>(null);

  const [localChatModel, setLocalChatModel] = useState(chatApiModel);
  const [localSyncModel, setLocalSyncModel] = useState(syncApiModel);
  const [isChatInfoLoading, setIsChatInfoLoading] = useState(false);
  const [isSyncInfoLoading, setIsSyncInfoLoading] = useState(false);
  const [chatModelInfo, setChatModelInfo] = useState<ModelInfo | null>(null);
  const [syncModelInfo, setSyncModelInfo] = useState<ModelInfo | null>(null);
  const [chatModelInfoError, setChatModelInfoError] = useState<string | null>(null);
  const [syncModelInfoError, setSyncModelInfoError] = useState<string | null>(null);
  const [isAdvancedSettingsOpen, setIsAdvancedSettingsOpen] = useState(false);

  const formatTokens = (value?: number) => {
    if (typeof value !== 'number' || Number.isNaN(value) || value <= 0) {
      return 'N/A';
    }
    if (!Number.isFinite(value)) {
      return 'Unlimited';
    }
    return `${value.toLocaleString()} tokens`;
  };

  const formatPrice = (value?: number) => {
    if (typeof value !== 'number' || Number.isNaN(value)) {
      return 'N/A';
    }
    const fractionDigits = value >= 1 ? 2 : value >= 0.1 ? 3 : 4;
    return `$${value.toFixed(fractionDigits)} / 1M tokens`;
  };

  const formatBooleanLabel = (value?: boolean) => (value ? '지원' : '미지원');

  const updateLlmConfigValue = useCallback(
    (key: keyof ApiConfiguration, value: any) => {
      setLlmConfig((previous) => {
        const nextConfig = previous ? { ...previous } : ({} as ApiConfiguration);
        (nextConfig as Record<string, any>)[key] = value;
        return nextConfig;
      });
      setLlmError(null);
    },
    [setLlmConfig, setLlmError]
  );

  const inputClass =
    'w-full text-xs font-mono border-2 border-black px-2 py-1 bg-retro-white text-black focus:outline-none focus:bg-retro-lightest';

  const loadModels = useCallback(
    async (providerId: string) => {
      if (!providerId) {
        return;
      }
      try {
        setIsLoadingModels(true);
        const models = await window.electronAPI.llm.refreshModels(providerId);
        setModelOptions((prev) => ({ ...prev, [providerId]: models }));
        setLlmError(null);
      } catch (error) {
        console.error('Failed to refresh model list:', error);
        setLlmError('모델 목록을 불러오지 못했습니다.');
      } finally {
        setIsLoadingModels(false);
      }
    },
    []
  );

  const loadConfigurationData = useCallback(async () => {
    try {
      const config = await window.electronAPI.llm.getConfig();
      const providers = await window.electronAPI.llm.getProviders();
      setLlmConfig(config);
      setLlmProviders(providers);

      const providerId = config.apiProvider || providers[0]?.id || '';
      setSelectedProvider(providerId);

      if (config.apiModelId) {
        setLocalChatModel(config.apiModelId);
        setChatApiModel(config.apiModelId);
      } else {
        setLocalChatModel('');
      }

      if (config.syncApiModel) {
        setLocalSyncModel(config.syncApiModel);
        setSyncApiModel(config.syncApiModel);
      } else {
        setLocalSyncModel('');
      }

      setLlmError(null);
      return { config, providerId };
    } catch (error) {
      console.error('Failed to refresh LLM providers:', error);
      setLlmError('LLM 설정을 불러오지 못했습니다.');
      return undefined;
    }
  }, [setChatApiModel, setSyncApiModel]);

  const handleProviderChange = useCallback(
    async (providerId: string) => {
      if (!providerId) {
        setSelectedProvider('');
        setLocalChatModel('');
        setLocalSyncModel('');
        setChatModelInfo(null);
        setSyncModelInfo(null);
        setChatModelInfoError(null);
        setSyncModelInfoError(null);
        return;
      }
      setSelectedProvider(providerId);
      updateLlmConfigValue('apiProvider', providerId);
      setChatModelInfo(null);
      setSyncModelInfo(null);
      setChatModelInfoError(null);
      setSyncModelInfoError(null);
      await loadModels(providerId);
      setLocalChatModel('');
      setLocalSyncModel('');
    },
    [loadModels, updateLlmConfigValue]
  );

  const handleFieldChange = useCallback(
    (field: LLMProviderInfo['fields'][number], value: any) => {
      updateLlmConfigValue(field.configKey as keyof ApiConfiguration, value);
    },
    [updateLlmConfigValue]
  );

  const renderProviderField = (field: LLMProviderInfo['fields'][number]) => {
    // Skip model-select fields as we render them separately
    if (field.type === 'model-select') {
      return null;
    }

    const currentValue = llmConfig ? (llmConfig as Record<string, any>)[field.configKey] : undefined;
    switch (field.type) {
      case 'checkbox':
        return (
          <input
            type="checkbox"
            checked={Boolean(currentValue)}
            onChange={(event) => handleFieldChange(field, event.target.checked)}
            className="h-4 w-4"
          />
        );
      case 'number':
        return (
          <input
            type="number"
            value={typeof currentValue === 'number' ? currentValue : ''}
            min={field.min}
            max={field.max}
            placeholder={field.placeholder}
            className={inputClass}
            onChange={(event) => {
              const value = event.target.value;
              handleFieldChange(field, value === '' ? undefined : Number(value));
            }}
          />
        );
      case 'select':
        return (
          <select
            value={typeof currentValue === 'string' ? currentValue : ''}
            className={inputClass}
            onChange={(event) => handleFieldChange(field, event.target.value)}
          >
            <option value="">Select...</option>
            {(field.options ?? []).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );
      default:
        return (
          <input
            type={field.type === 'password' ? 'password' : 'text'}
            value={typeof currentValue === 'string' ? currentValue : ''}
            placeholder={field.placeholder}
            className={inputClass}
            onChange={(event) => handleFieldChange(field, event.target.value)}
          />
        );
    }
  };

  const renderModelSelector = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    icon: React.ReactNode,
    description: string
  ) => {
    const models = modelOptions[selectedProvider] ?? [];
    const datalistId = `llm-models-${label.toLowerCase().replace(/\s+/g, '-')}-${selectedProvider || 'default'}`;

    return (
      <div className="border-3 border-black p-4 bg-retro-white hover:bg-white transition-colors"
           style={{ boxShadow: '4px 4px 0 0 #000000' }}>
        <div className="flex items-start gap-3 mb-3">
          <div className="p-2 bg-retro-black border-2 border-black" style={{ boxShadow: '2px 2px 0 0 #000000' }}>
            {icon}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <label className="text-sm font-mono uppercase font-bold text-black tracking-wider">
                {label}
              </label>
            </div>
            <p className="text-[10px] font-mono text-black">
              {description}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            list={datalistId}
            value={value}
            placeholder="모델 ID를 입력하거나 선택하세요"
            className="flex-1 text-sm font-mono border-3 border-black px-3 py-2 bg-retro-lightest text-black focus:outline-none focus:bg-white"
            style={{ boxShadow: '3px 3px 0 0 #000000' }}
            onChange={(event) => onChange(event.target.value)}
          />
          <datalist id={datalistId}>
            {models.map((model) => (
              <option key={model} value={model} />
            ))}
          </datalist>
        </div>
        {value && (
          <div className="mt-2 px-2 py-1 bg-retro-black text-white text-[10px] font-mono border-2 border-black inline-block"
               style={{ boxShadow: '2px 2px 0 0 #000000' }}>
            ▸ {value}
          </div>
        )}
      </div>
    );
  };

  const renderModelInfoPanel = (
    title: string,
    modelId: string,
    info: ModelInfo | null,
    isLoading: boolean,
    error: string | null
  ) => {
    const pricingEntries =
      info?.inputPrice !== undefined ||
      info?.outputPrice !== undefined ||
      info?.cacheReadsPrice !== undefined ||
      info?.cacheWritesPrice !== undefined
        ? [
            { label: '입력', value: info?.inputPrice },
            { label: '출력', value: info?.outputPrice },
            { label: '캐시 Read', value: info?.cacheReadsPrice },
            { label: '캐시 Write', value: info?.cacheWritesPrice },
          ].filter((entry) => typeof entry.value === 'number' && !Number.isNaN(entry.value as number))
        : [];
    const hasPricing = pricingEntries.length > 0;
    const thinkingConfig = info?.thinkingConfig;
    const hasThinking =
      !!thinkingConfig &&
      (typeof thinkingConfig.maxBudget === 'number' ||
        typeof thinkingConfig.outputPrice === 'number' ||
        (Array.isArray(thinkingConfig.outputPriceTiers) && thinkingConfig.outputPriceTiers.length > 0));

    let content: React.ReactNode = null;

    if (!modelId) {
      content = (
        <p className="text-[10px] font-mono text-black">
          모델을 선택하면 상세 정보를 확인할 수 있습니다.
        </p>
      );
    } else if (isLoading) {
      content = (
        <p className="text-[10px] font-mono text-black">
          모델 세부 정보를 불러오는 중...
        </p>
      );
    } else if (info) {
      content = (
        <div className="space-y-3 text-[10px] font-mono text-black">
          <div className="border border-black bg-retro-lightest px-2 py-1 font-bold uppercase tracking-wider text-[10px]">
            ID ▸ <span className="font-normal break-all">{modelId}</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="font-bold uppercase text-black">Context Window</p>
              <p>{formatTokens(info.contextWindow)}</p>
            </div>
            <div>
              <p className="font-bold uppercase text-black">Max Output</p>
              <p>{formatTokens(info.maxTokens)}</p>
            </div>
          </div>

          <div>
            <p className="font-bold uppercase text-black mb-1">Supports</p>
            <div className="flex flex-wrap gap-2">
              <span className="px-2 py-1 border border-black bg-retro-lightest">
                Images · {formatBooleanLabel(info.supportsImages)}
              </span>
              <span className="px-2 py-1 border border-black bg-retro-lightest">
                Prompt Cache · {formatBooleanLabel(info.supportsPromptCache)}
              </span>
            </div>
          </div>

          <div>
            <p className="font-bold uppercase text-black mb-1">Pricing (1M tokens)</p>
            {hasPricing ? (
              <div className="grid grid-cols-2 gap-2">
                {pricingEntries.map((entry) => (
                  <div
                    key={entry.label}
                    className="flex items-center justify-between px-2 py-1 border border-black bg-retro-lightest"
                  >
                    <span className="font-bold uppercase">{entry.label}</span>
                    <span>{formatPrice(entry.value)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-2 py-1 border border-dashed border-black bg-retro-lightest">
                Pricing 데이터가 없습니다.
              </div>
            )}
          </div>

          {hasThinking && (
            <div>
              <p className="font-bold uppercase text-black mb-1">Thinking</p>
              <div className="flex flex-wrap gap-2">
                {typeof thinkingConfig?.maxBudget === 'number' && thinkingConfig.maxBudget > 0 && (
                  <span className="px-2 py-1 border border-black bg-retro-lightest">
                    최대 예산 · {formatTokens(thinkingConfig.maxBudget)}
                  </span>
                )}
                {typeof thinkingConfig?.outputPrice === 'number' && (
                  <span className="px-2 py-1 border border-black bg-retro-lightest">
                    추가 출력 · {formatPrice(thinkingConfig.outputPrice)}
                  </span>
                )}
              </div>
            </div>
          )}

          {info.description && (
            <div className="border border-black bg-retro-lightest px-2 py-2 leading-snug whitespace-pre-wrap">
              {info.description}
            </div>
          )}
        </div>
      );
    } else {
      content = (
        <div className="px-3 py-2 border-2 border-dashed border-black bg-retro-lightest text-[10px] font-mono font-bold text-black">
          {error ?? 'Model details unavailable'}
        </div>
      );
    }

    return (
      <div className="bg-retro-white border-3 border-black p-4" style={{ boxShadow: '5px 5px 0 0 #000000' }}>
        <div className="flex items-center gap-2 mb-3">
          <div className="p-2 bg-retro-black border-2 border-black" style={{ boxShadow: '2px 2px 0 0 #000000' }}>
            <Info size={16} className="text-white" />
          </div>
          <span className="text-sm font-mono uppercase font-bold text-black tracking-wider">
            {title}
          </span>
        </div>
        {content}
      </div>
    );
  };

  useEffect(() => {
    if (!isOpen) return;

    (async () => {
      const result = await loadConfigurationData();
      const providerId = result?.providerId;
      if (providerId) {
        await loadModels(providerId);
      }
    })();
  }, [isOpen, loadConfigurationData, loadModels]);

  useEffect(() => {
    if (!selectedProvider) {
      return;
    }
    if (modelOptions[selectedProvider]) {
      return;
    }
    void loadModels(selectedProvider);
  }, [selectedProvider, modelOptions, loadModels]);

  useEffect(() => {
    setLocalChatModel(chatApiModel);
  }, [chatApiModel]);

  useEffect(() => {
    setLocalSyncModel(syncApiModel);
  }, [syncApiModel]);

  useEffect(() => {
    if (!isOpen) {
      setIsAdvancedSettingsOpen(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !selectedProvider || !localChatModel) {
      if (!localChatModel) {
        setChatModelInfo(null);
        setChatModelInfoError(null);
      }
      setIsChatInfoLoading(false);
      return;
    }

    let isCancelled = false;
    setIsChatInfoLoading(true);
    setChatModelInfoError(null);

    window.electronAPI.llm
      .getModelInfo(selectedProvider, localChatModel)
      .then((info) => {
        if (isCancelled) {
          return;
        }
        if (info) {
          setChatModelInfo(info);
          setChatModelInfoError(null);
        } else {
          setChatModelInfo(null);
          setChatModelInfoError('Model details unavailable');
        }
      })
      .catch((error) => {
        console.error('Failed to load chat model info:', error);
        if (!isCancelled) {
          setChatModelInfo(null);
          setChatModelInfoError('Model details unavailable');
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsChatInfoLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [isOpen, selectedProvider, localChatModel]);

  useEffect(() => {
    if (!isOpen || !selectedProvider || !localSyncModel) {
      if (!localSyncModel) {
        setSyncModelInfo(null);
        setSyncModelInfoError(null);
      }
      setIsSyncInfoLoading(false);
      return;
    }

    let isCancelled = false;
    setIsSyncInfoLoading(true);
    setSyncModelInfoError(null);

    window.electronAPI.llm
      .getModelInfo(selectedProvider, localSyncModel)
      .then((info) => {
        if (isCancelled) {
          return;
        }
        if (info) {
          setSyncModelInfo(info);
          setSyncModelInfoError(null);
        } else {
          setSyncModelInfo(null);
          setSyncModelInfoError('Model details unavailable');
        }
      })
      .catch((error) => {
        console.error('Failed to load sync model info:', error);
        if (!isCancelled) {
          setSyncModelInfo(null);
          setSyncModelInfoError('Model details unavailable');
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsSyncInfoLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [isOpen, selectedProvider, localSyncModel]);

  const currentProvider = useMemo(
    () => llmProviders.find((provider) => provider.id === selectedProvider) ?? null,
    [llmProviders, selectedProvider]
  );

  const handleSave = async () => {
    if (!llmConfig) {
      setLlmError('LLM 설정이 로드되지 않았습니다.');
      return;
    }

    const updatedConfig: ApiConfiguration = {
      ...llmConfig,
      apiProvider: selectedProvider || llmConfig.apiProvider,
      apiModelId: localChatModel,
      syncApiModel: localSyncModel,
    };

    try {
      if (onSaveConfig) {
        const persisted = await onSaveConfig(updatedConfig, {
          chatModelId: localChatModel,
          syncModelId: localSyncModel,
        });
        if (persisted) {
          setLlmConfig(persisted);
        }
      } else {
        await window.electronAPI.llm.setConfig(updatedConfig);
      }

      // 저장 후 설정을 다시 로드
      await loadConfigurationData();

      // 핵심 수정: 저장한 값으로 즉시 전역 상태 업데이트
      setChatApiModel(localChatModel);
      setSyncApiModel(localSyncModel);

      setLlmError(null);
      onClose();
    } catch (error) {
      console.error('Failed to save provider configuration:', error);
      setLlmError('설정을 저장하지 못했습니다.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
      <div className="bg-retro-lightest border-4 border-black w-full max-w-3xl max-h-[85vh] flex flex-col"
           style={{ boxShadow: '12px 12px 0 0 #000000' }}>
        {/* Header */}
        <div className="p-4 border-b-4 border-black flex justify-between items-center bg-retro-black shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-retro-white border-2 border-black" style={{ boxShadow: '3px 3px 0 0 #000000' }}>
              <Settings size={20} className="text-black" />
            </div>
            <div>
              <h3 className="font-bold font-mono uppercase text-lg tracking-wider text-white">
                ┌─ Provider 설정 ─┐
              </h3>
              <p className="text-[10px] font-mono text-retro-lighter mt-0.5 uppercase">
                AI 모델 및 Provider 구성
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-2 bg-retro-mid border-2 border-black text-white text-xs font-mono font-bold uppercase hover:bg-retro-mid-dark transition-all"
            style={{ boxShadow: '3px 3px 0 0 #000000' }}
          >
            <X size={16} />
          </button>
        </div>

        {llmError && (
          <div className="px-4 py-3 border-b-3 border-black bg-retro-mid text-white text-xs font-mono font-bold flex items-center gap-2">
            <span>⚠</span>
            {llmError}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-retro-lightest">
          {/* Provider Selection */}
          <div className="bg-retro-white border-3 border-black p-4" style={{ boxShadow: '5px 5px 0 0 #000000' }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-1 h-5 bg-black"></div>
              <span className="text-sm font-mono uppercase font-bold text-black tracking-wider">AI Provider 선택</span>
            </div>
            <select
              value={selectedProvider}
              onChange={(event) => handleProviderChange(event.target.value)}
              className="w-full text-sm font-mono border-3 border-black px-3 py-2 bg-retro-lightest text-black focus:outline-none focus:bg-white"
              style={{ boxShadow: '3px 3px 0 0 #000000' }}
            >
              <option value="">{llmProviders.length === 0 ? 'Loading...' : 'Provider를 선택하세요'}</option>
              {llmProviders.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.name}
                </option>
              ))}
            </select>
            {currentProvider && (
              <div className="mt-2 text-[10px] font-mono text-white bg-retro-black border-2 border-black px-2 py-1 inline-block uppercase font-bold"
                   style={{ boxShadow: '2px 2px 0 0 #000000' }}>
                ▸ {currentProvider.name}
              </div>
            )}
          </div>

          {/* Provider Fields */}
          {currentProvider && currentProvider.fields.filter(f => f.type !== 'model-select').length > 0 && (
            <div className="bg-retro-white border-3 border-black p-4" style={{ boxShadow: '5px 5px 0 0 #000000' }}>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1 h-5 bg-black"></div>
                <span className="text-sm font-mono uppercase font-bold text-black tracking-wider">
                  Provider 설정
                </span>
              </div>
              <div className="space-y-3">
                {currentProvider.fields.filter(f => f.type !== 'model-select').map((field) => (
                  <div key={field.configKey} className="flex flex-col gap-2">
                    <label className="text-xs font-mono uppercase font-bold text-black">
                      {field.label}
                    </label>
                    {renderProviderField(field)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Model Selection */}
          {currentProvider && (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <div className="w-1 h-6 bg-black"></div>
                  <span className="text-sm font-mono uppercase font-bold text-black tracking-wider">
                    모델 선택
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => loadModels(selectedProvider)}
                  disabled={!selectedProvider || isLoadingModels}
                  className="px-3 py-2 border-3 border-black bg-retro-white text-xs font-mono font-bold uppercase hover:bg-white transition-all disabled:opacity-40"
                  title="모델 목록 새로고침"
                  style={{ boxShadow: '3px 3px 0 0 #000000' }}
                >
                  <div className="flex items-center gap-2">
                    <RefreshCw className={`h-4 w-4 ${isLoadingModels ? 'animate-spin' : ''}`} />
                    <span>새로고침</span>
                  </div>
                </button>
              </div>

              {renderModelSelector(
                '채팅 모델',
                localChatModel,
                (value) => {
                  setLocalChatModel(value);
                  setChatModelInfo(null);
                  setChatModelInfoError(null);
                },
                <MessageSquare size={20} className="text-white" />,
                '대화 및 일반 채팅에 사용될 AI 모델'
              )}
             {renderModelInfoPanel(
                '채팅 모델 정보',
                localChatModel,
                chatModelInfo,
                isChatInfoLoading,
                chatModelInfoError
              )}

              {renderModelSelector(
                '동기화 모델',
                localSyncModel,
                (value) => {
                  setLocalSyncModel(value);
                  setSyncModelInfo(null);
                  setSyncModelInfoError(null);
                },
                <GitBranch size={20} className="text-white" />,
                '파일 분석 및 동기화 작업에 사용될 AI 모델'
              )}
                {renderModelInfoPanel(
                  '동기화 모델 정보',
                  localSyncModel,
                  syncModelInfo,
                  isSyncInfoLoading,
                  syncModelInfoError
                )}
            </div>
          )}

          {/* Advanced Settings */}
          <div className="bg-retro-white border-3 border-black p-4" style={{ boxShadow: '5px 5px 0 0 #000000' }}>
            <button
              type="button"
              onClick={() => setIsAdvancedSettingsOpen((previous) => !previous)}
              className="w-full flex items-center justify-between px-3 py-2 border-3 border-black bg-retro-lightest text-xs font-mono font-bold uppercase hover:bg-white transition-all"
              style={{ boxShadow: '3px 3px 0 0 #000000' }}
            >
              <span>Advanced Settings</span>
              {isAdvancedSettingsOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {isAdvancedSettingsOpen && (
              <div className="mt-4 space-y-6">
                {/* Chat Model Settings */}
                <div className="border-3 border-black bg-retro-lightest p-4">
                  <div className="flex items-center gap-2 mb-4">
                    <MessageSquare size={16} className="text-black" />
                    <h4 className="text-xs font-mono uppercase font-bold text-black">채팅 모델 설정</h4>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2 text-black">
                    {/* Chat Max Output Tokens */}
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-mono uppercase font-bold">Max Output Tokens</label>
                      <input
                        type="number"
                        min={0}
                        value={
                          typeof llmConfig?.chatMaxTokens === 'number'
                            ? llmConfig.chatMaxTokens
                            : ''
                        }
                        className={inputClass}
                        placeholder={chatModelInfo?.maxTokens ? String(chatModelInfo.maxTokens) : ''}
                        onChange={(event) =>
                          updateLlmConfigValue(
                            'chatMaxTokens',
                            event.target.value === '' ? undefined : Number(event.target.value)
                          )
                        }
                      />
                      <p className="text-[10px] font-mono text-retro-mid">
                        채팅 모델의 최대 출력 토큰을 설정합니다.
                      </p>
                    </div>

                    {/* Chat Thinking Budget Tokens - Only show if chat model supports thinkingConfig */}
                    {chatModelInfo?.thinkingConfig && (
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-mono uppercase font-bold">Thinking Budget Tokens</label>
                        <input
                          type="number"
                          min={0}
                          max={chatModelInfo.thinkingConfig.maxBudget}
                          value={
                            typeof llmConfig?.chatThinkingBudgetTokens === 'number'
                              ? llmConfig.chatThinkingBudgetTokens
                              : ''
                          }
                          className={inputClass}
                          placeholder={
                            chatModelInfo.thinkingConfig.maxBudget
                              ? `최대: ${chatModelInfo.thinkingConfig.maxBudget}`
                              : '0'
                          }
                          onChange={(event) =>
                            updateLlmConfigValue(
                              'chatThinkingBudgetTokens',
                              event.target.value === '' ? undefined : Number(event.target.value)
                            )
                          }
                        />
                        <p className="text-[10px] font-mono text-retro-mid">
                          채팅 모델의 Thinking 토큰 예산을 설정합니다.
                        </p>
                      </div>
                    )}

                    {/* Chat Reasoning Effort - Only show for OpenAI reasoning models and xAI Grok */}
                    {(() => {
                      const modelId = localChatModel.toLowerCase();
                      const isReasoningModel =
                        (selectedProvider === 'openai' || selectedProvider === 'openai-native') &&
                        (modelId.includes('o1') || modelId.includes('o3') || modelId.includes('gpt-5')) ||
                        (selectedProvider === 'xai' && modelId.includes('grok'));

                      return isReasoningModel ? (
                        <div className="flex flex-col gap-2">
                          <label className="text-xs font-mono uppercase font-bold">Reasoning Effort</label>
                          <select
                            value={typeof llmConfig?.chatReasoningEffort === 'string' ? llmConfig.chatReasoningEffort : ''}
                            className={inputClass}
                            onChange={(event) =>
                              updateLlmConfigValue('chatReasoningEffort', event.target.value || undefined)
                            }
                          >
                            <option value="">기본값</option>
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                          </select>
                          <p className="text-[10px] font-mono text-retro-mid">
                            채팅 모델의 추론 강도를 제어합니다.
                          </p>
                        </div>
                      ) : null;
                    })()}
                  </div>
                </div>

                {/* Sync Model Settings */}
                <div className="border-3 border-black bg-retro-lightest p-4">
                  <div className="flex items-center gap-2 mb-4">
                    <GitBranch size={16} className="text-black" />
                    <h4 className="text-xs font-mono uppercase font-bold text-black">동기화 모델 설정</h4>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2 text-black">
                    {/* Sync Max Output Tokens */}
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-mono uppercase font-bold">Max Output Tokens</label>
                      <input
                        type="number"
                        min={0}
                        value={
                          typeof llmConfig?.syncMaxTokens === 'number'
                            ? llmConfig.syncMaxTokens
                            : ''
                        }
                        className={inputClass}
                        placeholder={syncModelInfo?.maxTokens ? String(syncModelInfo.maxTokens) : ''}
                        onChange={(event) =>
                          updateLlmConfigValue(
                            'syncMaxTokens',
                            event.target.value === '' ? undefined : Number(event.target.value)
                          )
                        }
                      />
                      <p className="text-[10px] font-mono text-retro-mid">
                        동기화 모델의 최대 출력 토큰을 설정합니다.
                      </p>
                    </div>

                    {/* Sync Thinking Budget Tokens - Only show if sync model supports thinkingConfig */}
                    {syncModelInfo?.thinkingConfig && (
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-mono uppercase font-bold">Thinking Budget Tokens</label>
                        <input
                          type="number"
                          min={0}
                          max={syncModelInfo.thinkingConfig.maxBudget}
                          value={
                            typeof llmConfig?.syncThinkingBudgetTokens === 'number'
                              ? llmConfig.syncThinkingBudgetTokens
                              : ''
                          }
                          className={inputClass}
                          placeholder={
                            syncModelInfo.thinkingConfig.maxBudget
                              ? `최대: ${syncModelInfo.thinkingConfig.maxBudget}`
                              : '0'
                          }
                          onChange={(event) =>
                            updateLlmConfigValue(
                              'syncThinkingBudgetTokens',
                              event.target.value === '' ? undefined : Number(event.target.value)
                            )
                          }
                        />
                        <p className="text-[10px] font-mono text-retro-mid">
                          동기화 모델의 Thinking 토큰 예산을 설정합니다.
                        </p>
                      </div>
                    )}

                    {/* Sync Reasoning Effort - Only show for OpenAI reasoning models and xAI Grok */}
                    {(() => {
                      const modelId = localSyncModel.toLowerCase();
                      const isReasoningModel =
                        (selectedProvider === 'openai' || selectedProvider === 'openai-native') &&
                        (modelId.includes('o1') || modelId.includes('o3') || modelId.includes('gpt-5')) ||
                        (selectedProvider === 'xai' && modelId.includes('grok'));

                      return isReasoningModel ? (
                        <div className="flex flex-col gap-2">
                          <label className="text-xs font-mono uppercase font-bold">Reasoning Effort</label>
                          <select
                            value={typeof llmConfig?.syncReasoningEffort === 'string' ? llmConfig.syncReasoningEffort : ''}
                            className={inputClass}
                            onChange={(event) =>
                              updateLlmConfigValue('syncReasoningEffort', event.target.value || undefined)
                            }
                          >
                            <option value="">기본값</option>
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                          </select>
                          <p className="text-[10px] font-mono text-retro-mid">
                            동기화 모델의 추론 강도를 제어합니다.
                          </p>
                        </div>
                      ) : null;
                    })()}
                  </div>
                </div>

                {/* Global Settings */}
                <div className="border-3 border-black bg-retro-lightest p-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Settings size={16} className="text-black" />
                    <h4 className="text-xs font-mono uppercase font-bold text-black">전역 설정</h4>
                  </div>
                  <div className="grid gap-4 text-black">
                    {/* Request Timeout */}
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-mono uppercase font-bold">Request Timeout (ms)</label>
                      <input
                        type="number"
                        min={0}
                        value={
                          typeof llmConfig?.requestTimeoutMs === 'number'
                            ? llmConfig.requestTimeoutMs
                            : ''
                        }
                        className={inputClass}
                        onChange={(event) =>
                          updateLlmConfigValue(
                            'requestTimeoutMs',
                            event.target.value === '' ? undefined : Number(event.target.value)
                          )
                        }
                      />
                      <p className="text-[10px] font-mono text-retro-mid">
                        API 요청 타임아웃(밀리초)을 설정합니다. 비워두면 기본값을 사용합니다.
                      </p>
                    </div>

                    {/* Delay Between Sync Requests */}
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-mono uppercase font-bold">
                        요청 간 지연 시간 (ms)
                        <span className="ml-1 text-[10px] normal-case">(Delay Between Sync Requests)</span>
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={
                          typeof llmConfig?.syncRequestDelayMs === 'number'
                            ? llmConfig.syncRequestDelayMs
                            : ''
                        }
                        placeholder="100"
                        className={inputClass}
                        onChange={(event) =>
                          updateLlmConfigValue(
                            'syncRequestDelayMs',
                            event.target.value === '' ? undefined : Number(event.target.value)
                          )
                        }
                      />
                      <p className="text-[10px] font-mono text-retro-mid">
                        동기화 요청 사이에 둘 지연(밀리초)을 설정합니다. 비워두면 기본값 100ms를 사용합니다.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t-4 border-black bg-retro-white flex justify-between items-center shrink-0">
          <p className="text-[10px] font-mono text-black uppercase font-bold">
            ▸ 모델을 변경하면 즉시 적용됩니다
          </p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-retro-lighter border-3 border-black text-black text-sm font-mono font-bold uppercase hover:bg-retro-white transition-all"
              style={{ boxShadow: '3px 3px 0 0 #000000' }}
            >
              취소
            </button>
            <button
              onClick={handleSave}
              className="px-6 py-2 bg-retro-black border-3 border-black text-white text-sm font-mono font-bold uppercase hover:bg-retro-darker transition-all"
              style={{ boxShadow: '4px 4px 0 0 #000000' }}
            >
              저장하기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProviderSettingsModal;
