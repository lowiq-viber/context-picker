import type { Session, SaveSessionRequest, LoadSessionResult } from '@shared/types';

/**
 * SessionService - 렌더러에서 IPC를 통해 세션을 제어
 */
class SessionService {
  async list(): Promise<Session[]> {
    return await window.electronAPI.session.list();
  }

  async save(payload: SaveSessionRequest): Promise<Session> {
    return await window.electronAPI.session.save(payload);
  }

  async load(id: string): Promise<LoadSessionResult> {
    return await window.electronAPI.session.load(id);
  }

  async delete(id: string): Promise<boolean> {
    return await window.electronAPI.session.delete(id);
  }

  async update(
    id: string,
    updates: { name?: string; description?: string }
  ): Promise<Session> {
    return await window.electronAPI.session.update(id, updates);
  }
}

export const sessionService = new SessionService();
