import { create } from 'zustand';
import type {
  FileAnalysisResult,
  FileAnalysisRunEvent,
  AgentLoopStatus,
  AgentStatusUpdate,
  AgentLogEntry,
} from '@shared/types';

type AnalysisRunState = {
  runId: string;
  task: string;
  files: string[];
  status: 'created' | 'in_progress' | 'completed' | 'error';
  results: Record<string, FileAnalysisResult>;
  currentFile?: string;
  error?: string;
  startedAt: string;
  updatedAt: string;
};

interface UIState {
  // Modal states
  isTemplateModalOpen: boolean;
  isSessionSaveOpen: boolean;
  isSessionListOpen: boolean;
  isLogPanelOpen: boolean;
  isProviderSettingsOpen: boolean;

  // Confirmation modal state
  confirmationModal: {
    isOpen: boolean;
    type: 'alert' | 'confirm';
    title?: string;
    message: string;
    onConfirm: () => void;
    onCancel?: () => void;
    confirmText?: string;
    cancelText?: string;
  } | null;

  // Syncing state
  syncingFiles: string[];
  isSyncingAll: boolean;

  // Copy options
  includeFullStructure: boolean;

  // Session notice
  sessionNotice: { type: 'success' | 'error'; message: string } | null;

  // File deep analysis status
  analyzingFiles: Record<string, { status: 'analyzing' | 'completed'; result?: FileAnalysisResult }>;
  analysisRuns: Record<string, AnalysisRunState>;

  // Agent loop state
  agentStatus: AgentLoopStatus;
  agentStatusDetail?: string;
  agentCycle?: number;
  agentTool?: AgentStatusUpdate['tool'];
  agentLastUpdated?: string;
  agentLogs: AgentLogEntry[];

  // Actions
  openTemplateModal: () => void;
  closeTemplateModal: () => void;
  openSessionSave: () => void;
  closeSessionSave: () => void;
  openSessionList: () => void;
  closeSessionList: () => void;
  openLogPanel: () => void;
  closeLogPanel: () => void;
  openProviderSettings: () => void;
  closeProviderSettings: () => void;

  // Confirmation modal actions
  showAlert: (message: string, title?: string, onConfirm?: () => void) => void;
  showConfirm: (
    message: string,
    onConfirm: () => void,
    onCancel?: () => void,
    options?: { title?: string; confirmText?: string; cancelText?: string }
  ) => void;
  closeConfirmationModal: () => void;

  addSyncingFile: (path: string) => void;
  removeSyncingFile: (path: string) => void;
  setSyncingFiles: (paths: string[]) => void;
  setIsSyncingAll: (isSyncing: boolean) => void;

  setIncludeFullStructure: (include: boolean) => void;

  setSessionNotice: (notice: { type: 'success' | 'error'; message: string } | null) => void;

  startFileAnalysis: (path: string) => void;
  completeFileAnalysis: (path: string, result?: FileAnalysisResult) => void;
  clearFileAnalysis: (path: string) => void;
  upsertAnalysisRun: (event: FileAnalysisRunEvent) => void;
  removeAnalysisRun: (runId: string) => void;
  clearAnalysisRuns: () => void;
  setAgentStatus: (update: AgentStatusUpdate) => void;
  addAgentLog: (entry: AgentLogEntry) => void;
  clearAgentLogs: () => void;
}

/**
 * UI store - manages UI state (modals, syncing, notifications)
 * Single Responsibility: UI state management
 */
export const useUIStore = create<UIState>((set) => ({
  // Initial state
  isTemplateModalOpen: false,
  isSessionSaveOpen: false,
  isSessionListOpen: false,
  isLogPanelOpen: false,
  isProviderSettingsOpen: false,
  confirmationModal: null,
  syncingFiles: [],
  isSyncingAll: false,
  includeFullStructure: false,
  sessionNotice: null,
  analyzingFiles: {},
  analysisRuns: {},
  agentStatus: 'idle',
  agentStatusDetail: undefined,
  agentCycle: undefined,
  agentTool: undefined,
  agentLastUpdated: undefined,
  agentLogs: [],

  // Modal actions
  openTemplateModal: () => set({ isTemplateModalOpen: true }),
  closeTemplateModal: () => set({ isTemplateModalOpen: false }),
  openSessionSave: () => set({ isSessionSaveOpen: true }),
  closeSessionSave: () => set({ isSessionSaveOpen: false }),
  openSessionList: () => set({ isSessionListOpen: true }),
  closeSessionList: () => set({ isSessionListOpen: false }),
  openLogPanel: () => set({ isLogPanelOpen: true }),
  closeLogPanel: () => set({ isLogPanelOpen: false }),
  openProviderSettings: () => set({ isProviderSettingsOpen: true }),
  closeProviderSettings: () => set({ isProviderSettingsOpen: false }),

  // Syncing actions
  addSyncingFile: (path) =>
    set((state) => ({
      syncingFiles: state.syncingFiles.includes(path)
        ? state.syncingFiles
        : [...state.syncingFiles, path],
    })),

  removeSyncingFile: (path) =>
    set((state) => ({
      syncingFiles: state.syncingFiles.filter((p) => p !== path),
    })),

  setSyncingFiles: (paths) => set({ syncingFiles: paths }),

  setIsSyncingAll: (isSyncing) => set({ isSyncingAll: isSyncing }),

  // Copy actions
  setIncludeFullStructure: (include) => set({ includeFullStructure: include }),

  // Notice actions
  setSessionNotice: (notice) => set({ sessionNotice: notice }),

  startFileAnalysis: (path) =>
    set((state) => ({
      analyzingFiles: {
        ...state.analyzingFiles,
        [path]: { status: 'analyzing' },
      },
    })),

  completeFileAnalysis: (path, result) =>
    set((state) => ({
      analyzingFiles: {
        ...state.analyzingFiles,
        [path]: { status: 'completed', result },
      },
    })),

  clearFileAnalysis: (path) =>
    set((state) => {
      const { [path]: _removed, ...rest } = state.analyzingFiles;
      return { analyzingFiles: rest };
    }),

  upsertAnalysisRun: (event) =>
    set((state) => {
      const existing = state.analysisRuns[event.runId];
      const mergedResults = {
        ...(existing?.results ?? {}),
        ...(event.results ?? {}),
      };

      const nextState: AnalysisRunState = {
        runId: event.runId,
        task: event.task,
        files: event.files,
        status: event.status,
        results: mergedResults,
        currentFile: event.status === 'completed' ? undefined : event.currentFile ?? existing?.currentFile,
        error: event.error ?? existing?.error,
        startedAt: event.startedAt ?? existing?.startedAt ?? new Date().toISOString(),
        updatedAt: event.updatedAt ?? new Date().toISOString(),
      };

      return {
        analysisRuns: {
          ...state.analysisRuns,
          [event.runId]: nextState,
        },
      };
    }),

  removeAnalysisRun: (runId) =>
    set((state) => {
      const { [runId]: _removed, ...rest } = state.analysisRuns;
      return { analysisRuns: rest };
    }),

  clearAnalysisRuns: () => set({ analysisRuns: {} }),

  setAgentStatus: (update) =>
    set(() => ({
      agentStatus: update.status,
      agentStatusDetail: update.detail,
      agentCycle: update.cycle,
      agentTool: update.tool,
      agentLastUpdated: update.timestamp,
    })),

  addAgentLog: (entry) =>
    set((state) => ({
      agentLogs: [...state.agentLogs, entry].slice(-100),
    })),

  clearAgentLogs: () => set({ agentLogs: [] }),

  // Confirmation modal actions
  showAlert: (message, title, onConfirm) =>
    set({
      confirmationModal: {
        isOpen: true,
        type: 'alert',
        title,
        message,
        onConfirm: () => {
          onConfirm?.();
          set({ confirmationModal: null });
        },
      },
    }),

  showConfirm: (message, onConfirm, onCancel, options) =>
    set({
      confirmationModal: {
        isOpen: true,
        type: 'confirm',
        title: options?.title,
        message,
        confirmText: options?.confirmText,
        cancelText: options?.cancelText,
        onConfirm: () => {
          onConfirm();
          set({ confirmationModal: null });
        },
        onCancel: () => {
          onCancel?.();
          set({ confirmationModal: null });
        },
      },
    }),

  closeConfirmationModal: () => set({ confirmationModal: null }),
}));
