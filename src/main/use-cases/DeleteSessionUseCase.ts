import type { SessionService } from '../core/SessionService';

/**
 * DeleteSessionUseCase - 세션 삭제 책임
 */
export class DeleteSessionUseCase {
  constructor(private sessionService: SessionService) {}

  /**
   * 세션 삭제 실행
   */
  async execute(id: string): Promise<boolean> {
    return await this.sessionService.delete(id);
  }
}
