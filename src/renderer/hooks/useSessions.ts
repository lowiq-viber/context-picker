import { useCallback, useEffect, useState } from 'react';
import type { Session, SaveSessionRequest, LoadSessionResult } from '@shared/types';
import { sessionService } from '../services/SessionService';

interface UseSessionsState {
  sessions: Session[];
  isLoading: boolean;
  error: string | null;
  refreshSessions: () => Promise<void>;
  saveSession: (payload: SaveSessionRequest) => Promise<Session>;
  loadSession: (id: string) => Promise<LoadSessionResult>;
  deleteSession: (id: string) => Promise<void>;
  updateSession: (id: string, updates: { name?: string; description?: string }) => Promise<Session>;
}

/**
 * useSessions - 세션 목록과 CRUD 함수를 제공하는 커스텀 훅
 */
export function useSessions(): UseSessionsState {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshSessions = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await sessionService.list();
      setSessions(data);
    } catch (err) {
      console.error('세션 목록 조회 실패:', err);
      setError('세션 목록을 불러오지 못했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSessions().catch((err) => {
      console.error('세션 초기 로드 실패:', err);
    });
  }, [refreshSessions]);

  const saveSession = useCallback(async (payload: SaveSessionRequest) => {
    setError(null);
    const session = await sessionService.save(payload);
    setSessions((prev) => {
      const merged = [session, ...prev.filter((item) => item.id !== session.id)];
      return merged.sort((a, b) => {
        const timeA = new Date(a.updatedAt ?? a.createdAt).getTime();
        const timeB = new Date(b.updatedAt ?? b.createdAt).getTime();
        return timeB - timeA;
      });
    });
    return session;
  }, []);

  const loadSession = useCallback(async (id: string) => {
    setError(null);
    return await sessionService.load(id);
  }, []);

  const deleteSession = useCallback(async (id: string) => {
    setError(null);
    const success = await sessionService.delete(id);
    if (success) {
      setSessions((prev) => prev.filter((session) => session.id !== id));
    }
  }, []);

  const updateSession = useCallback(async (id: string, updates: { name?: string; description?: string }) => {
    setError(null);
    const updated = await sessionService.update(id, updates);
    setSessions((prev) => {
      const next = prev.map((session) => (session.id === id ? updated : session));
      return next.sort((a, b) => {
        const timeA = new Date(a.updatedAt ?? a.createdAt).getTime();
        const timeB = new Date(b.updatedAt ?? b.createdAt).getTime();
        return timeB - timeA;
      });
    });
    return updated;
  }, []);

  return {
    sessions,
    isLoading,
    error,
    refreshSessions,
    saveSession,
    loadSession,
    deleteSession,
    updateSession,
  };
}
