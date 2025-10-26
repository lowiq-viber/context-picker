import { useCallback } from 'react';
import type { Session } from '@shared/types';
import {
  useProjectStore,
  useSelectionStore,
  useChatStore,
  useUIStore,
  useFileTreeStore,
} from '../stores';

interface UseAppActionsParams {
  saveSession: (payload: any) => Promise<Session>;
  loadSession: (id: string) => Promise<any>;
  deleteSession: (id: string) => Promise<boolean>;
  updateSession: (id: string, updates: any) => Promise<Session>;
  refreshSessions: () => Promise<void>;
  setSessionNotice: (notice: { type: 'success' | 'error'; message: string } | null) => void;
}

export function useAppActions({
  saveSession,
  loadSession,
  deleteSession,
  updateSession,
  refreshSessions,
  setSessionNotice,
}: UseAppActionsParams) {
  const projectPath = useProjectStore((state) => state.projectPath);
  const setProjectPath = useProjectStore((state) => state.setProjectPath);
  const setIsProjectInitialized = useProjectStore((state) => state.setIsProjectInitialized);

  const { addSyncingFile, removeSyncingFile, setSyncingFiles } = useUIStore();
  const syncingFiles = useUIStore((state) => state.syncingFiles);

  const syncApiModel = useChatStore((state) => state.syncApiModel);
  const setMessages = useChatStore((state) => state.setMessages);
  const clearMessages = useChatStore((state) => state.clearMessages);
  const chatMessages = useChatStore((state) => state.chatMessages);

  const setSelectedFiles = useSelectionStore((state) => state.setSelectedFiles);
  const clearSelection = useSelectionStore((state) => state.clearSelection);
  const selectedFiles = useSelectionStore((state) => state.selectedFiles);

  const filesMap = useFileTreeStore((state) => state.files);

  const handleLoadProject = useCallback(async () => {
    try {
      const loaded = await window.electronAPI.project.loadProject();
      if (loaded) {
        clearSelection();
        clearMessages();
        setSyncingFiles([]);
        setIsProjectInitialized(false);
      }
    } catch (error) {
      console.error('Failed to load project:', error);
      setSessionNotice({ type: 'error', message: '프로젝트 로드 중 오류가 발생했습니다.' });
    }
  }, [clearSelection, clearMessages, setSyncingFiles, setIsProjectInitialized, setSessionNotice]);

  const handleSyncFile = useCallback(
    async (filePath: string): Promise<boolean> => {
      if (syncingFiles.includes(filePath)) return true;

      addSyncingFile(filePath);
      try {
        const result = await window.electronAPI.project.syncFile(filePath, syncApiModel);
        if (!result?.success) {
          if (result?.error) {
            setSessionNotice({ type: 'error', message: result.error });
          }
          removeSyncingFile(filePath);
          return false;
        }
        removeSyncingFile(filePath);
        return true;
      } catch (error) {
        console.error('Failed to sync file:', error);
        removeSyncingFile(filePath);
        setSessionNotice({ type: 'error', message: '파일 동기화 중 오류가 발생했습니다.' });
        return false;
      }
    },
    [addSyncingFile, removeSyncingFile, syncApiModel, syncingFiles, setSessionNotice]
  );

  const handleSessionSave = useCallback(
    async ({ name, description }: { name: string; description?: string }) => {
      const selectedFileObjects = selectedFiles
        .map((path) => filesMap.get(path))
        .filter((file): file is NonNullable<typeof file> => file !== undefined);

      const fileTokenMap = selectedFileObjects.reduce<Record<string, number>>((acc, file) => {
        acc[file.path] = file.tokens;
        return acc;
      }, {});

      try {
        await saveSession({
          name,
          description: description?.trim() || undefined,
          chatMessages,
          selectedFiles,
          projectPath: projectPath ?? undefined,
          fileTokenMap,
        });
        setSessionNotice({
          type: 'success',
          message: `"${name}" 세션이 저장되었습니다.`,
        });
      } catch (error) {
        setSessionNotice({
          type: 'error',
          message: '세션 저장 중 오류가 발생했습니다.',
        });
        throw error;
      } finally {
        refreshSessions().catch((refreshError) =>
          console.error('세션 목록 갱신 실패:', refreshError)
        );
      }
    },
    [chatMessages, selectedFiles, projectPath, saveSession, refreshSessions, setSessionNotice, filesMap]
  );

  const handleSessionLoad = useCallback(
    async (session: Session) => {
      const performLoad = async () => {
        const result = await loadSession(session.id);
        setMessages(
          Array.isArray(result.session.chatMessages) ? result.session.chatMessages : []
        );
        setSelectedFiles(Array.isArray(result.validFiles) ? result.validFiles : []);

        const sessionProjectPath = result.session.metadata.projectPath;
        if (sessionProjectPath && sessionProjectPath !== projectPath) {
          setProjectPath(sessionProjectPath);
          setIsProjectInitialized(false);
        }

        const missingCount = result.missingFiles.length;
        setSessionNotice({
          type: 'success',
          message: missingCount
            ? `"${session.name}" 세션을 불러왔습니다. 누락된 파일 ${missingCount}개는 제외되었습니다.`
            : `"${session.name}" 세션을 불러왔습니다.`,
        });
      };

      if (chatMessages.length > 0 || selectedFiles.length > 0) {
        const { showConfirm } = useUIStore.getState();
        return new Promise<void>((resolve) => {
          showConfirm(
            '현재 대화와 선택된 파일이 초기화됩니다. 계속하시겠습니까?',
            async () => {
              try {
                await performLoad();
              } catch (error) {
                console.error('세션 불러오기 실패:', error);
                setSessionNotice({
                  type: 'error',
                  message: '세션 불러오기 중 오류가 발생했습니다.',
                });
                throw error;
              } finally {
                refreshSessions().catch((refreshError) =>
                  console.error('세션 목록 갱신 실패:', refreshError)
                );
                resolve();
              }
            },
            () => resolve()
          );
        });
      }

      try {
        await performLoad();
      } catch (error) {
        console.error('세션 불러오기 실패:', error);
        setSessionNotice({
          type: 'error',
          message: '세션 불러오기 중 오류가 발생했습니다.',
        });
        throw error;
      } finally {
        refreshSessions().catch((refreshError) =>
          console.error('세션 목록 갱신 실패:', refreshError)
        );
      }
    },
    [
      chatMessages.length,
      selectedFiles.length,
      loadSession,
      projectPath,
      refreshSessions,
      setMessages,
      setSelectedFiles,
      setProjectPath,
      setIsProjectInitialized,
      setSessionNotice,
      chatMessages,
      selectedFiles,
    ]
  );

  const handleSessionDelete = useCallback(
    async (sessionId: string) => {
      try {
        const deleted = await deleteSession(sessionId);
        if (deleted) {
          setSessionNotice({
            type: 'success',
            message: '세션이 삭제되었습니다.',
          });
        }
      } catch (error) {
        console.error('세션 삭제 실패:', error);
        setSessionNotice({
          type: 'error',
          message: '세션 삭제 중 오류가 발생했습니다.',
        });
        throw error;
      } finally {
        refreshSessions().catch((refreshError) =>
          console.error('세션 목록 갱신 실패:', refreshError)
        );
      }
    },
    [deleteSession, refreshSessions, setSessionNotice]
  );

  const handleSessionUpdate = useCallback(
    async (sessionId: string, updates: any) => {
      try {
        const updated = await updateSession(sessionId, updates);
        setSessionNotice({
          type: 'success',
          message: `"${updated.name}" 세션 정보가 수정되었습니다.`,
        });
      } catch (error) {
        console.error('세션 편집 실패:', error);
        setSessionNotice({
          type: 'error',
          message: '세션 수정 중 오류가 발생했습니다.',
        });
        throw error;
      } finally {
        refreshSessions().catch((refreshError) =>
          console.error('세션 목록 갱신 실패:', refreshError)
        );
      }
    },
    [updateSession, refreshSessions, setSessionNotice]
  );

  return {
    handleLoadProject,
    handleSyncFile,
    handleSessionSave,
    handleSessionLoad,
    handleSessionDelete,
    handleSessionUpdate,
  };
}
