import type {
  AIGenerateOptions,
  AIGenerateResult,
  SyncFileMetadataRequest,
  Template,
  AgentResponse,
} from '@shared/types';

/**
 * AIService - AI 관련 IPC 통신 추상화
 * 모든 AI 관련 IPC 호출을 캡슐화합니다.
 */
class AIService {
  /**
   * AI로 콘텐츠를 생성합니다.
   * @param options 생성 옵션
   * @returns 생성 결과
   */
  async generateContent(options: AIGenerateOptions): Promise<AIGenerateResult> {
    return await window.electronAPI.ai.generateContent(options);
  }

  /**
   * 파일 메타데이터를 동기화합니다.
   * @param request 동기화 요청
   * @param template 사용할 템플릿
   * @param model 사용할 AI 모델
   * @returns 생성된 메타데이터 문자열
   */
  async syncFileMetadata(
    request: SyncFileMetadataRequest,
    template: Template,
    model: string
  ): Promise<string> {
    return await window.electronAPI.ai.syncFileMetadata(request, template, model);
  }

  /**
   * 파일 동기화를 취소합니다.
   * @param filePath 취소할 파일 경로
   * @returns 성공 여부
   */
  async cancelSync(filePath: string): Promise<boolean> {
    return await window.electronAPI.ai.cancelSync(filePath);
  }

  /**
   * 채팅 요청을 처리합니다.
   * @param request 채팅 요청 객체
   * @returns 에이전트 응답
   */
  async processChat(request: any): Promise<AgentResponse> {
    return await window.electronAPI.ai.processChat(request);
  }

  /**
   * API 키로 AI를 초기화합니다.
   * @param apiKey API 키
   */
  async initializeWithApiKey(apiKey: string): Promise<void> {
    return await window.electronAPI.ai.initializeWithApiKey(apiKey);
  }
}

export const aiService = new AIService();
