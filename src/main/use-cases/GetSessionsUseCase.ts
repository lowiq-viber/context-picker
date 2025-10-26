import type { SessionService } from '../core/SessionService';
import type { Session } from '../../shared/types';

/**
 * GetSessionsUseCase - 저장된 세션 목록 조회
 */
export class GetSessionsUseCase {
  constructor(private sessionService: SessionService) {}

  /**
   * 최신순으로 정렬된 세션 목록 반환
   */
  async execute(): Promise<Session[]> {
    const sessions = await this.sessionService.getAll();
    return [...sessions].sort((a, b) => {
      const timeA = new Date(a.updatedAt ?? a.createdAt).getTime();
      const timeB = new Date(b.updatedAt ?? b.createdAt).getTime();
      return timeB - timeA;
    });
  }
}
