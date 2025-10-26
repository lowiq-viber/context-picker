import React, { useEffect, useMemo } from 'react';
import { isElectronAPIAvailable } from './utils/electron-check';
import { useFileWatcher } from './hooks/useFileWatcher';
import { useApiLogs } from './hooks/useApiLogs';
import { useSessions } from './hooks/useSessions';
import { useTemplates } from './hooks/useTemplates';

// Store hooks
import {
  useProjectStore,
  useFileTreeStore,
  useFileStateStore,
  useSelectionStore,
  useUIStore,
  useTemplateStore,
  useAgentPreviewStore,
  useChatStore,
} from './stores';

// Components
import FileExplorer from './components/FileExplorer';
import SelectedFilesPanel from './components/SelectedFilesPanel';
import ChatPanel from './components/ChatPanel';
import ApiLogPanel from './components/ApiLogPanel';
import TemplateManagementModal from './components/TemplateManagementModal';
import SessionSaveDialog from './components/SessionSaveDialog';
import SessionListModal from './components/SessionListModal';
import ConfirmationModal from './components/ConfirmationModal';
import { Terminal } from 'lucide-react';
import PendingSelectionToast from './components/PendingSelectionToast';
import { eventListenerService } from './services/EventListenerService';

const electronAPIAvailable = isElectronAPIAvailable();

/**
 * Main App Component - Refactored with Zustand stores
 * Following Single Responsibility and Clean Architecture principles
 */
const App: React.FC = () => {
  // Check Electron API availability
  if (!electronAPIAvailable) {
    return (
      <div className="flex h-screen items-center justify-center bg-retro-darkest">
        <div className="max-w-md p-8 retro-panel text-center">
          <h2 className="text-2xl font-bold font-mono uppercase mb-4 tracking-wider">
            ⚠ System Error
          </h2>
          <div className="retro-separator my-4"></div>
          <p className="text-retro-darker mb-4 font-mono text-sm">
            Electron preload script not loaded
          </p>
          <ul className="text-left text-xs font-mono mb-4 space-y-2 retro-panel-dark p-4">
            <li>▸ Application needs rebuild</li>
            <li>▸ Preload script path incorrect</li>
            <li>▸ Running in browser mode</li>
          </ul>
          <div className="retro-separator my-4"></div>
          <p className="text-xs font-mono">
            RUN: <code className="bg-retro-dark text-retro-white px-3 py-1 border-2 border-black">npm run dev</code>
          </p>
        </div>
      </div>
    );
  }

  // Store selectors (only those needed for App.tsx)
  const projectPath = useProjectStore((s) => s.projectPath);

  const setIsProjectInitialized = useProjectStore((s) => s.setIsProjectInitialized);

  const fileTree = useFileTreeStore((s) => s.tree);
  const filesMap = useFileTreeStore((s) => s.files);

  const fileStates = useFileStateStore((s) => s.fileStates);
  const setFileStates = useFileStateStore((s) => s.setFileStates);
  const setSelectedFiles = useSelectionStore((s) => s.setSelectedFiles);
  const selectedFiles = useSelectionStore((s) => s.selectedFiles);

  const templates = useTemplateStore(s => s.templates);
  const setTemplates = useTemplateStore(s => s.setTemplates);
  const updateSelectionPreview = useAgentPreviewStore((state) => state.updateFromAgent);
  const clearSelectionPreview = useAgentPreviewStore((state) => state.clearFromAgent);

  const setChatMessages = useChatStore(s => s.setMessages);

  // Convert Map to Array only when needed (memoized) - for modals
  const allFiles = React.useMemo(() => Array.from(filesMap.values()), [filesMap]);

  const {
    isTemplateModalOpen,
    isSessionSaveOpen,
    isSessionListOpen,
    sessionNotice,
    confirmationModal,
    closeTemplateModal,
    closeSessionSave,
    closeSessionList,
    setSessionNotice,
    closeConfirmationModal,
    startFileAnalysis,
    completeFileAnalysis,
    clearFileAnalysis,
    upsertAnalysisRun,
    removeAnalysisRun,
    setAgentStatus,
    addAgentLog,
  } = useUIStore();

  // Templates management
  const { handleTemplatesChange } = useTemplates(setTemplates);

  // File watcher with store integration
  useFileWatcher();

  // Project initialization with store integration
  // API logs
  const { apiLogs, isLogPanelOpen, setIsLogPanelOpen, clearApiLogs } = useApiLogs();

  // Sessions management (for modals)
  const {
    sessions,
    isLoading: isSessionLoading,
    error: sessionError,
    refreshSessions,
    saveSession,
    loadSession,
    deleteSession,
    updateSession,
  } = useSessions();

  // Session handlers for modals
  const handleSessionSave = React.useCallback(
    async ({ name, description }: { name: string; description?: string }) => {
      const selectedFileObjects = selectedFiles
        .map(path => filesMap.get(path))
        .filter((file): file is NonNullable<typeof file> => file !== undefined);

      const fileTokenMap = selectedFileObjects.reduce<Record<string, number>>((acc, file) => {
        acc[file.path] = file.tokens;
        return acc;
      }, {});

      try {
        await saveSession({
          name,
          description: description?.trim() || undefined,
          chatMessages: useChatStore.getState().chatMessages,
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
    [selectedFiles, filesMap, projectPath, saveSession, refreshSessions, setSessionNotice]
  );

  const handleSessionLoad = React.useCallback(
    async (session: any) => {
      const chatMessages = useChatStore.getState().chatMessages;
      if (chatMessages.length > 0 || selectedFiles.length > 0) {
        // Use non-blocking modal instead of window.confirm
        const { showConfirm } = useUIStore.getState();
        return new Promise<void>((resolve) => {
          showConfirm(
            '현재 대화와 선택된 파일이 초기화됩니다. 계속하시겠습니까?',
            async () => {
              try {
                const result = await loadSession(session.id);
                setChatMessages(
                  Array.isArray(result.session.chatMessages) ? result.session.chatMessages : []
                );
                setSelectedFiles(
                  Array.isArray(result.validFiles) ? result.validFiles : []
                );

                const sessionProjectPath = result.session.metadata.projectPath;
                if (sessionProjectPath && sessionProjectPath !== projectPath) {
                  useProjectStore.getState().setProjectPath(sessionProjectPath);
                  setIsProjectInitialized(false);
                }

                const missingCount = result.missingFiles.length;
                setSessionNotice({
                  type: 'success',
                  message: missingCount
                    ? `"${session.name}" 세션을 불러왔습니다. 누락된 파일 ${missingCount}개는 제외되었습니다.`
                    : `"${session.name}" 세션을 불러왔습니다.`,
                });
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

      // No confirmation needed, proceed directly
      try {
        const result = await loadSession(session.id);
        setChatMessages(
          Array.isArray(result.session.chatMessages) ? result.session.chatMessages : []
        );
        setSelectedFiles(
          Array.isArray(result.validFiles) ? result.validFiles : []
        );

        const sessionProjectPath = result.session.metadata.projectPath;
        if (sessionProjectPath && sessionProjectPath !== projectPath) {
          useProjectStore.getState().setProjectPath(sessionProjectPath);
          setIsProjectInitialized(false);
        }

        const missingCount = result.missingFiles.length;
        setSessionNotice({
          type: 'success',
          message: missingCount
            ? `"${session.name}" 세션을 불러왔습니다. 누락된 파일 ${missingCount}개는 제외되었습니다.`
            : `"${session.name}" 세션을 불러왔습니다.`,
        });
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
    [selectedFiles.length, loadSession, projectPath, refreshSessions, setChatMessages, setSelectedFiles, setIsProjectInitialized, setSessionNotice]
  );

  const handleSessionDelete = React.useCallback(
    async (session: any) => {
      try {
        await deleteSession(session.id);
        setSessionNotice({
          type: 'success',
          message: `"${session.name}" 세션이 삭제되었습니다.`,
        });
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

  const handleSessionUpdate = React.useCallback(
    async (id: string, updates: { name?: string; description?: string }) => {
      try {
        const updated = await updateSession(id, updates);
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

  // Auto-dismiss session notice
  useEffect(() => {
    if (!sessionNotice) return;
    const timeout = setTimeout(() => setSessionNotice(null), 3200);
    return () => clearTimeout(timeout);
  }, [sessionNotice, setSessionNotice]);

  // Event listeners using EventListenerService
  useEffect(() => {
    const timers: number[] = [];

    const unsubscribe = eventListenerService.onFileAnalysisStatus((status) => {
      if (status.status === 'analyzing') {
        startFileAnalysis(status.filePath);
        return;
      }

      if (status.status === 'completed') {
        completeFileAnalysis(status.filePath, status.result);
        const timer = window.setTimeout(() => {
          clearFileAnalysis(status.filePath);
        }, 2800);
        timers.push(timer);
      }
    });

    return () => {
      unsubscribe?.();
      timers.forEach((id) => clearTimeout(id));
    };
  }, [startFileAnalysis, completeFileAnalysis, clearFileAnalysis]);

  useEffect(() => {
    const timers: number[] = [];

    const unsubscribe = eventListenerService.onFileAnalysisRun((event) => {
      upsertAnalysisRun(event);

      // 분석이 완료되면 3초 후 UI에서 제거
      if (event.status === 'completed' || event.status === 'error') {
        const timer = window.setTimeout(() => {
          removeAnalysisRun(event.runId);
        }, 3000);
        timers.push(timer);
      }
    });

    return () => {
      unsubscribe?.();
      timers.forEach((id) => clearTimeout(id));
    };
  }, [upsertAnalysisRun, removeAnalysisRun]);

  useEffect(() => {
    const unsubscribeStatus = eventListenerService.onAgentStatus((update) => {
      setAgentStatus(update);
    });

    const unsubscribeLog = eventListenerService.onAgentLog((entry) => {
      addAgentLog(entry);
    });

    const unsubscribePreview = eventListenerService.onAgentSelectionPreview((payload) => {
      if (payload.status === 'cleared') {
        clearSelectionPreview(payload);
        return;
      }
      updateSelectionPreview(payload);
    });

    return () => {
      unsubscribeStatus?.();
      unsubscribeLog?.();
      unsubscribePreview?.();
    };
  }, [setAgentStatus, addAgentLog, updateSelectionPreview, clearSelectionPreview]);

  useEffect(() => {
    const unsubscribe = eventListenerService.onChatMessage((message) => {
      setChatMessages((prev) => [...prev, message]);
    });

    return () => {
      unsubscribe?.();
    };
  }, [setChatMessages]);

  return (
    <>
      <PendingSelectionToast />

      <div className="flex h-screen bg-retro-darkest p-4 gap-4">
        <FileExplorer />
        <SelectedFilesPanel />
        <ChatPanel />
      </div>

      <button
        type="button"
        onClick={() => setIsLogPanelOpen(true)}
        className="fixed bottom-6 right-6 z-50 bg-retro-white border-3 border-black text-black p-3 font-mono font-bold transition-all hover:bg-retro-lighter focus:outline-none"
        style={{ boxShadow: '4px 4px 0 0 #000000' }}
        title="API 로그 보기"
        aria-label="API 로그 보기"
        onMouseDown={(e) => {
          e.currentTarget.style.boxShadow = '2px 2px 0 0 #000000';
          e.currentTarget.style.transform = 'translate(2px, 2px)';
        }}
        onMouseUp={(e) => {
          e.currentTarget.style.boxShadow = '4px 4px 0 0 #000000';
          e.currentTarget.style.transform = 'translate(0, 0)';
        }}
      >
        <Terminal className="h-5 w-5" />
      </button>

      {isLogPanelOpen && (
        <ApiLogPanel
          logs={apiLogs}
          onClose={() => setIsLogPanelOpen(false)}
          onClear={clearApiLogs}
        />
      )}

      {sessionNotice && (
        <div
          className={`fixed top-6 right-6 z-[60] border-3 border-black px-6 py-3 text-sm font-mono font-bold uppercase tracking-wider ${
            sessionNotice.type === 'success'
              ? 'bg-retro-white text-black'
              : 'bg-retro-dark text-white'
          }`}
          style={{ boxShadow: '4px 4px 0 0 #000000' }}
        >
          {sessionNotice.message}
        </div>
      )}

      <SessionSaveDialog
        isOpen={isSessionSaveOpen}
        onClose={closeSessionSave}
        onSave={handleSessionSave}
      />

      <SessionListModal
        isOpen={isSessionListOpen}
        onClose={closeSessionList}
        sessions={sessions}
        isLoading={isSessionLoading}
        error={sessionError}
        onRefresh={refreshSessions}
        onLoad={handleSessionLoad}
        onDelete={handleSessionDelete}
        onUpdate={handleSessionUpdate}
      />

      <TemplateManagementModal
        isOpen={isTemplateModalOpen}
        onClose={closeTemplateModal}
        templates={templates}
        fileStates={fileStates}
        allFiles={allFiles}
        onTemplatesChange={handleTemplatesChange}
        onFileStatesChange={setFileStates}
      />

      {confirmationModal && (
        <ConfirmationModal
          isOpen={confirmationModal.isOpen}
          type={confirmationModal.type}
          title={confirmationModal.title}
          message={confirmationModal.message}
          onConfirm={confirmationModal.onConfirm}
          onCancel={confirmationModal.onCancel}
          confirmText={confirmationModal.confirmText}
          cancelText={confirmationModal.cancelText}
        />
      )}
    </>
  );
};

export default App;
