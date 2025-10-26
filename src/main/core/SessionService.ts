import type { Session } from '../../shared/types';
import type { StorageService } from './StorageService';

/**
 * SessionService - 세션 데이터의 저장과 조회를 담당
 * StorageService에 의존해 영속성을 유지한다
 */
export class SessionService {
  constructor(private storageService: StorageService) {}

  /**
   * 전체 세션 목록을 반환
   */
  async getAll(): Promise<Session[]> {
    return [...(this.storageService.get('sessions') ?? [])];
  }

  /**
   * 특정 ID의 세션을 조회
   */
  async getById(id: string): Promise<Session | undefined> {
    const sessions = await this.getAll();
    return sessions.find((session) => session.id === id);
  }

  /**
   * 세션을 추가하고 저장
   */
  async create(session: Session): Promise<Session> {
    const sessions = await this.getAll();
    const nextSessions = [...sessions, session];
    this.storageService.set('sessions', nextSessions);
    return session;
  }

  /**
   * 세션을 업데이트하고 저장
   */
  async update(id: string, updates: Partial<Session>): Promise<Session> {
    const sessions = await this.getAll();
    const index = sessions.findIndex((session) => session.id === id);

    if (index === -1) {
      throw new Error(`세션을 찾을 수 없습니다: ${id}`);
    }

    const updatedSession: Session = {
      ...sessions[index],
      ...updates,
      id,
    };

    const nextSessions = [...sessions];
    nextSessions[index] = updatedSession;
    this.storageService.set('sessions', nextSessions);

    return updatedSession;
  }

  /**
   * 세션을 삭제하고 결과 반환
   */
  async delete(id: string): Promise<boolean> {
    const sessions = await this.getAll();
    const index = sessions.findIndex((session) => session.id === id);

    if (index === -1) {
      return false;
    }

    const nextSessions = [...sessions];
    nextSessions.splice(index, 1);
    this.storageService.set('sessions', nextSessions);

    return true;
  }
}
