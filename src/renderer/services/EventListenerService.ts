import type {
  FileAnalysisStatus,
  FileAnalysisRunEvent,
  AgentStatusUpdate,
  AgentLogEntry,
  AgentSelectionPreviewPayload,
  ChatMessage,
  ApiLog,
} from '@shared/types';

/**
 * EventListenerService - 이벤트 리스너 관리 서비스
 * Main 프로세스로부터 오는 이벤트 리스너를 중앙에서 관리합니다.
 */
class EventListenerService {
  /**
   * 파일 분석 상태 이벤트 리스너를 등록합니다.
   * @param callback 이벤트 발생 시 호출될 콜백
   * @returns 리스너 제거 함수
   */
  onFileAnalysisStatus(callback: (status: FileAnalysisStatus) => void): () => void {
    if (!window.electronAPI?.onFileAnalysisStatus) {
      return () => {};
    }
    return window.electronAPI.onFileAnalysisStatus(callback);
  }

  /**
   * 파일 분석 실행 이벤트 리스너를 등록합니다.
   * @param callback 이벤트 발생 시 호출될 콜백
   * @returns 리스너 제거 함수
   */
  onFileAnalysisRun(callback: (event: FileAnalysisRunEvent) => void): () => void {
    if (!window.electronAPI?.onFileAnalysisRun) {
      return () => {};
    }
    return window.electronAPI.onFileAnalysisRun(callback);
  }

  /**
   * 에이전트 상태 업데이트 이벤트 리스너를 등록합니다.
   * @param callback 이벤트 발생 시 호출될 콜백
   * @returns 리스너 제거 함수
   */
  onAgentStatus(callback: (update: AgentStatusUpdate) => void): () => void {
    if (!window.electronAPI?.agent) {
      return () => {};
    }
    return window.electronAPI.agent.onStatus(callback);
  }

  /**
   * 에이전트 로그 이벤트 리스너를 등록합니다.
   * @param callback 이벤트 발생 시 호출될 콜백
   * @returns 리스너 제거 함수
   */
  onAgentLog(callback: (entry: AgentLogEntry) => void): () => void {
    if (!window.electronAPI?.agent) {
      return () => {};
    }
    return window.electronAPI.agent.onLog(callback);
  }

  /**
   * 에이전트 선택 미리보기 이벤트 리스너를 등록합니다.
   * @param callback 이벤트 발생 시 호출될 콜백
   * @returns 리스너 제거 함수
   */
  onAgentSelectionPreview(callback: (payload: AgentSelectionPreviewPayload) => void): () => void {
    if (!window.electronAPI?.agent) {
      return () => {};
    }
    return window.electronAPI.agent.onSelectionPreview(callback);
  }

  /**
   * 채팅 메시지 이벤트 리스너를 등록합니다.
   * @param callback 이벤트 발생 시 호출될 콜백
   * @returns 리스너 제거 함수
   */
  onChatMessage(callback: (message: ChatMessage) => void): () => void {
    if (!window.electronAPI?.onChatMessage) {
      return () => {};
    }
    return window.electronAPI.onChatMessage(callback);
  }

  /**
   * API 로그 이벤트 리스너를 등록합니다.
   * @param callback 이벤트 발생 시 호출될 콜백
   * @returns 리스너 제거 함수
   */
  onApiLog(callback: (log: ApiLog) => void): () => void {
    if (!window.electronAPI?.api) {
      return () => {};
    }
    return window.electronAPI.api.onLog(callback);
  }
}

export const eventListenerService = new EventListenerService();
