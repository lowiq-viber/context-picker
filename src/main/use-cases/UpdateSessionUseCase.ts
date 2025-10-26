import type { SessionService } from '../core/SessionService';
import type { Session } from '../../shared/types';

interface UpdateSessionPayload {
  name?: string;
  description?: string;
}

/**
 * UpdateSessionUseCase - 세션 메타데이터 수정
 */
export class UpdateSessionUseCase {
  constructor(private sessionService: SessionService) {}

  /**
   * 세션 이름과 설명을 갱신
   */
  async execute(id: string, payload: UpdateSessionPayload): Promise<Session> {
    const updates: UpdateSessionPayload = {};

    if (payload.name !== undefined) {
      const trimmed = payload.name.trim();
      if (!trimmed) {
        throw new Error('세션 이름은 비울 수 없습니다.');
      }
      updates.name = trimmed;
    }

    if (payload.description !== undefined) {
      updates.description = payload.description.trim() || undefined;
    }

    const patch: Partial<Session> = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    return await this.sessionService.update(id, patch);
  }
}
