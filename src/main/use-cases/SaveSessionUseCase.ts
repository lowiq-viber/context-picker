import { randomUUID } from 'crypto';
import type { SessionService } from '../core/SessionService';
import type { SaveSessionRequest, Session } from '../../shared/types';
import { countTokens } from '../../shared/utils';

/**
 * SaveSessionUseCase - 현재 컨텍스트를 새로운 세션으로 저장한다
 */
export class SaveSessionUseCase {
  constructor(private sessionService: SessionService) {}

  /**
   * 세션 저장 실행
   */
  async execute(payload: SaveSessionRequest): Promise<Session> {
    const name = payload.name?.trim();
    if (!name) {
      throw new Error('세션 이름은 필수입니다.');
    }

    const now = new Date().toISOString();
    const session: Session = {
      id: randomUUID(),
      name,
      description: payload.description?.trim() || undefined,
      createdAt: now,
      chatMessages: payload.chatMessages,
      selectedFiles: payload.selectedFiles,
      metadata: {
        fileCount: payload.selectedFiles.length,
        totalTokens: this.calculateTotalTokens(payload),
        messageCount: payload.chatMessages.length,
        projectPath: payload.projectPath,
      },
    };

    await this.sessionService.create(session);
    return session;
  }

  /**
   * 토큰 합계를 계산 (파일 토큰 + 메시지 토큰)
   */
  private calculateTotalTokens(payload: SaveSessionRequest): number {
    const fileTokens = Object.values(payload.fileTokenMap ?? {}).reduce(
      (sum, tokens) => sum + (tokens || 0),
      0
    );

    const messageTokens = payload.chatMessages.reduce(
      (sum, message) => sum + countTokens(message.content),
      0
    );

    return fileTokens + messageTokens;
  }
}
