import type { ApiConfiguration, ModelInfo } from '@shared/api';
import type { LLMProviderInfo } from '@shared/types';

/**
 * LLMService - LLM 설정 및 제공자 관리 IPC 통신 추상화
 * 모든 LLM 관련 IPC 호출을 캡슐화합니다.
 */
class LLMService {
  /**
   * 현재 LLM 설정을 가져옵니다.
   * @returns API 설정
   */
  async getConfig(): Promise<ApiConfiguration> {
    return await window.electronAPI.llm.getConfig();
  }

  /**
   * LLM 설정을 저장합니다.
   * @param config 저장할 API 설정
   * @returns 저장된 API 설정
   */
  async setConfig(config: ApiConfiguration): Promise<ApiConfiguration> {
    return await window.electronAPI.llm.setConfig(config);
  }

  /**
   * LLM 설정의 특정 필드를 업데이트합니다.
   * @param key 업데이트할 키
   * @param value 새로운 값
   * @returns 업데이트된 API 설정
   */
  async updateConfig<T = any>(key: string, value: T): Promise<ApiConfiguration> {
    return await window.electronAPI.llm.updateConfig(key, value);
  }

  /**
   * 사용 가능한 LLM 제공자 목록을 가져옵니다.
   * @returns LLM 제공자 정보 배열
   */
  async getProviders(): Promise<LLMProviderInfo[]> {
    return await window.electronAPI.llm.getProviders();
  }

  /**
   * 특정 제공자의 모델 목록을 새로고침합니다.
   * @param providerId 제공자 ID
   * @returns 모델 ID 배열
   */
  async refreshModels(providerId: string): Promise<string[]> {
    return await window.electronAPI.llm.refreshModels(providerId);
  }

  /**
   * 특정 모델의 상세 정보를 가져옵니다.
   * @param providerId 제공자 ID
   * @param modelId 모델 ID
   * @returns 모델 정보 (없으면 undefined)
   */
  async getModelInfo(providerId: string, modelId: string): Promise<ModelInfo | undefined> {
    return await window.electronAPI.llm.getModelInfo(providerId, modelId);
  }
}

export const llmService = new LLMService();
