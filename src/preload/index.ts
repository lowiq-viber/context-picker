import { contextBridge, ipcRenderer } from 'electron';
import type { ApiConfiguration, ModelInfo } from '@shared/api';
import type {
  FileTreeNode,
  AIGenerateOptions,
  AIGenerateResult,
  Template,
  ApiLog,
  Session,
  SaveSessionRequest,
  LoadSessionResult,
  SyncFileMetadataRequest,
  FileAnalysisStatus,
  FileAnalysisRunEvent,
  AgentStatusUpdate,
  AgentLogEntry,
  AgentResponse,
  ChatMessage,
  AgentSelectionPreviewPayload,
  LLMProviderInfo,
  ProjectStateBroadcast,
  CanonicalProjectState,
  FileFilters,
} from '../shared/types';

// IPC_CHANNELS defined inline to avoid require() issues in sandboxed preload
// This duplication is necessary due to Electron's security model
const IPC_CHANNELS = {
  STATE: {
    INITIAL: 'state:initial',
    UPDATED: 'state:updated',
  },
  ACTION: {
    RENDERER_READY: 'action:renderer-ready',
    LOAD_PROJECT: 'action:load-project',
    START_WATCHING: 'action:start-watching',
    STOP_WATCHING: 'action:stop-watching',
    SYNC_FILE: 'action:sync-file',
    UPDATE_FILE_TEMPLATE: 'action:update-file-template',
    SET_SELECTED_FILES: 'action:set-selected-files',
    SET_FILE_FILTERS: 'action:set-file-filters',
    REQUEST_STATE: 'action:request-state',
  },
  FILE_SYSTEM: {
    LOAD_PROJECT: 'file-system:load-project',
    READ_FILE: 'file-system:read-file',
    WRITE_FILE: 'file-system:write-file',
    GET_FILE_TREE: 'file-system:get-file-tree',
  },
  STORAGE: {
    GET: 'storage:get',
    SET: 'storage:set',
    DELETE: 'storage:delete',
    CLEAR: 'storage:clear',
  },
  AI: {
    GENERATE_CONTENT: 'ai:generate-content',
    SYNC_FILE_METADATA: 'ai:sync-file-metadata',
    CANCEL_SYNC: 'ai:cancel-sync',
    PROCESS_CHAT: 'ai:process-chat',
  },
  LLM: {
    GET_CONFIG: 'llm:get-config',
    SET_CONFIG: 'llm:set-config',
    UPDATE_CONFIG: 'llm:update-config',
    GET_PROVIDERS: 'llm:get-providers',
    REFRESH_MODELS: 'llm:refresh-models',
    GET_MODEL_INFO: 'llm:get-model-info',
  },
  TEMPLATES: {
    GET_ALL: 'templates:get-all',
    CREATE: 'templates:create',
    UPDATE: 'templates:update',
    DELETE: 'templates:delete',
    APPLY_TO_ALL: 'templates:apply-to-all',
    APPLY_TO_FILE: 'templates:apply-to-file',
  },
  SESSION: {
    LIST: 'session:list',
    SAVE: 'session:save',
    LOAD: 'session:load',
    DELETE: 'session:delete',
    UPDATE: 'session:update',
  },
  API: {
    LOG_EVENT: 'api:log-event',
  },
  AGENT: {
    STATUS_UPDATE: 'agent:status-update',
    LOG_EVENT: 'agent:log-event',
    SELECTION_PREVIEW: 'agent:selection-preview',
  },
  CHAT: {
    POST_UI_MESSAGE: 'chat:post-ui-message',
  },
  FILE_ANALYSIS: {
    STATUS_UPDATE: 'file-analysis:status-update',
    RUN_UPDATE: 'file-analysis:run-update',
  },
  WINDOW: {
    MINIMIZE: 'window:minimize',
    MAXIMIZE: 'window:maximize',
    CLOSE: 'window:close',
    GET_STATE: 'window:get-state',
  },
} as const;

/**
 * Preload script - Exposes safe API to renderer process
 * Following Dependency Inversion and Interface Segregation principles
 * Context isolation ensures security
 */

// Define the API interface exposed to renderer
export interface ElectronAPI {
  fileSystem: {
    loadProject(): Promise<{ tree: FileTreeNode[]; projectPath: string } | null>;
    readFile(filePath: string): Promise<string | null>;
    writeFile(filePath: string, content: string): Promise<boolean>;
    getFileTree(dirPath: string): Promise<FileTreeNode[]>;
  };

  agent: {
    onStatus(callback: (update: AgentStatusUpdate) => void): () => void;
    onLog(callback: (entry: AgentLogEntry) => void): () => void;
    onSelectionPreview(callback: (payload: AgentSelectionPreviewPayload) => void): () => void;
  };

  project: {
    rendererReady(): Promise<void>;
    loadProject(): Promise<boolean>;
    startWatching(projectPath: string): Promise<boolean>;
    stopWatching(): Promise<boolean>;
    syncFile(filePath: string, model: string): Promise<{ success: boolean; error?: string }>;
    updateFileTemplate(filePath: string, templateName: string): Promise<{ success: boolean; error?: string }>;
    setSelectedFiles(filePaths: string[]): Promise<void>;
    setFileFilters(fileFilters: Record<string, Partial<FileFilters>>): Promise<void>;
    requestState(): Promise<ProjectStateBroadcast>;
  };

  state: {
    onInitial(callback: (payload: ProjectStateBroadcast) => void): () => void;
    onUpdate(callback: (payload: ProjectStateBroadcast) => void): () => void;
  };

  storage: {
    get<T = any>(key: string): Promise<T | undefined>;
    set<T = any>(key: string, value: T): Promise<boolean>;
    delete(key: string): Promise<boolean>;
    clear(): Promise<boolean>;
  };

  ai: {
    generateContent(options: AIGenerateOptions): Promise<AIGenerateResult>;
    syncFileMetadata(request: SyncFileMetadataRequest, template: Template, model: string): Promise<string>;
    cancelSync(filePath: string): Promise<boolean>;
    processChat(request: any): Promise<AgentResponse>;
    initializeWithApiKey(apiKey: string): Promise<void>;
  };

  llm: {
    getConfig(): Promise<ApiConfiguration>;
    setConfig(config: ApiConfiguration): Promise<ApiConfiguration>;
    updateConfig<T = any>(key: string, value: T): Promise<ApiConfiguration>;
    getProviders(): Promise<LLMProviderInfo[]>;
    refreshModels(providerId: string): Promise<string[]>;
    getModelInfo(providerId: string, modelId: string): Promise<ModelInfo | undefined>;
  };

  templates: {
    getAll(): Promise<Template[]>;
    create(template: Omit<Template, 'id'>): Promise<Template>;
    update(id: number, updates: Partial<Omit<Template, 'id'>>): Promise<Template>;
    delete(id: number): Promise<boolean>;
    applyToAll(templateName: string, filePaths: string[]): Promise<Record<string, any>>;
    applyToFile(filePath: string, templateName: string): Promise<any>;
  };

  session: {
    list(): Promise<Session[]>;
    save(payload: SaveSessionRequest): Promise<Session>;
    load(id: string): Promise<LoadSessionResult>;
    delete(id: string): Promise<boolean>;
    update(id: string, updates: { name: string; description?: string }): Promise<Session>;
  };

  api: {
    onLog(callback: (log: ApiLog) => void): () => void;
  };

  window: {
    minimize(): Promise<boolean>;
    maximize(): Promise<boolean>;
    close(): Promise<boolean>;
    getState(): Promise<{ isMaximized: boolean; isMinimized: boolean; isFullScreen: boolean }>;
  };

  onFileAnalysisStatus: (callback: (status: FileAnalysisStatus) => void) => () => void;
  onFileAnalysisRun: (callback: (event: FileAnalysisRunEvent) => void) => () => void;
  onChatMessage: (callback: (message: ChatMessage) => void) => () => void;
}

// Implement the API
const electronAPI: ElectronAPI = {
  fileSystem: {
    loadProject: () => ipcRenderer.invoke(IPC_CHANNELS.FILE_SYSTEM.LOAD_PROJECT),
    readFile: (filePath) => ipcRenderer.invoke(IPC_CHANNELS.FILE_SYSTEM.READ_FILE, filePath),
    writeFile: (filePath, content) =>
      ipcRenderer.invoke(IPC_CHANNELS.FILE_SYSTEM.WRITE_FILE, filePath, content),
    getFileTree: (dirPath) => ipcRenderer.invoke(IPC_CHANNELS.FILE_SYSTEM.GET_FILE_TREE, dirPath),
  },

  agent: {
    onStatus: (callback) => {
      const listener = (_event: any, update: AgentStatusUpdate) => callback(update);
      ipcRenderer.on(IPC_CHANNELS.AGENT.STATUS_UPDATE, listener);
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.AGENT.STATUS_UPDATE, listener);
      };
    },
    onLog: (callback) => {
      const listener = (_event: any, entry: AgentLogEntry) => callback(entry);
      ipcRenderer.on(IPC_CHANNELS.AGENT.LOG_EVENT, listener);
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.AGENT.LOG_EVENT, listener);
      };
    },
    onSelectionPreview: (callback) => {
      const listener = (_event: any, payload: AgentSelectionPreviewPayload) => callback(payload);
      ipcRenderer.on(IPC_CHANNELS.AGENT.SELECTION_PREVIEW, listener);
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.AGENT.SELECTION_PREVIEW, listener);
      };
    },
  },

  project: {
    rendererReady: () => ipcRenderer.invoke(IPC_CHANNELS.ACTION.RENDERER_READY),
    loadProject: () => ipcRenderer.invoke(IPC_CHANNELS.ACTION.LOAD_PROJECT),
    startWatching: (projectPath) =>
      ipcRenderer.invoke(IPC_CHANNELS.ACTION.START_WATCHING, projectPath),
    stopWatching: () => ipcRenderer.invoke(IPC_CHANNELS.ACTION.STOP_WATCHING),
    syncFile: (filePath, model) =>
      ipcRenderer.invoke(IPC_CHANNELS.ACTION.SYNC_FILE, { filePath, model }),
    updateFileTemplate: (filePath, templateName) =>
      ipcRenderer.invoke(IPC_CHANNELS.ACTION.UPDATE_FILE_TEMPLATE, filePath, templateName),
    setSelectedFiles: (filePaths) =>
      ipcRenderer.invoke(IPC_CHANNELS.ACTION.SET_SELECTED_FILES, filePaths),
    setFileFilters: (fileFilters) =>
      ipcRenderer.invoke(IPC_CHANNELS.ACTION.SET_FILE_FILTERS, fileFilters),
    requestState: () => ipcRenderer.invoke(IPC_CHANNELS.ACTION.REQUEST_STATE),
  },

  state: {
    onInitial: (callback) => {
      const listener = (_event: any, payload: ProjectStateBroadcast) => callback(payload);
      ipcRenderer.on(IPC_CHANNELS.STATE.INITIAL, listener);
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.STATE.INITIAL, listener);
      };
    },
    onUpdate: (callback) => {
      const listener = (_event: any, payload: ProjectStateBroadcast) => callback(payload);
      ipcRenderer.on(IPC_CHANNELS.STATE.UPDATED, listener);
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.STATE.UPDATED, listener);
      };
    },
  },

  storage: {
    get: (key) => ipcRenderer.invoke(IPC_CHANNELS.STORAGE.GET, key),
    set: (key, value) => ipcRenderer.invoke(IPC_CHANNELS.STORAGE.SET, key, value),
    delete: (key) => ipcRenderer.invoke(IPC_CHANNELS.STORAGE.DELETE, key),
    clear: () => ipcRenderer.invoke(IPC_CHANNELS.STORAGE.CLEAR),
  },

  ai: {
    generateContent: (options) => ipcRenderer.invoke(IPC_CHANNELS.AI.GENERATE_CONTENT, options),
    syncFileMetadata: (request, template, model) =>
      ipcRenderer.invoke(IPC_CHANNELS.AI.SYNC_FILE_METADATA, request, template, model),
    cancelSync: (filePath) => ipcRenderer.invoke(IPC_CHANNELS.AI.CANCEL_SYNC, filePath),
    processChat: (request) => ipcRenderer.invoke(IPC_CHANNELS.AI.PROCESS_CHAT, request),
    initializeWithApiKey: async (apiKey: string) => {
      await ipcRenderer.invoke(IPC_CHANNELS.LLM.UPDATE_CONFIG, 'apiKey', apiKey);
      await ipcRenderer.invoke(IPC_CHANNELS.LLM.UPDATE_CONFIG, 'geminiApiKey', apiKey);
      await ipcRenderer.invoke(IPC_CHANNELS.LLM.UPDATE_CONFIG, 'apiProvider', 'gemini');
    },
  },

  llm: {
    getConfig: () => ipcRenderer.invoke(IPC_CHANNELS.LLM.GET_CONFIG),
    setConfig: (config) => ipcRenderer.invoke(IPC_CHANNELS.LLM.SET_CONFIG, config),
    updateConfig: (key, value) =>
      ipcRenderer.invoke(IPC_CHANNELS.LLM.UPDATE_CONFIG, key, value),
    getProviders: () => ipcRenderer.invoke(IPC_CHANNELS.LLM.GET_PROVIDERS),
    refreshModels: (providerId) =>
      ipcRenderer.invoke(IPC_CHANNELS.LLM.REFRESH_MODELS, providerId),
    getModelInfo: (providerId, modelId) =>
      ipcRenderer.invoke(IPC_CHANNELS.LLM.GET_MODEL_INFO, providerId, modelId),
  },

  templates: {
    getAll: () => ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES.GET_ALL),
    create: (template) => ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES.CREATE, template),
    update: (id, updates) => ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES.UPDATE, id, updates),
    delete: (id) => ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES.DELETE, id),
    applyToAll: (templateName, filePaths) =>
      ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES.APPLY_TO_ALL, templateName, filePaths),
    applyToFile: (filePath, templateName) =>
      ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES.APPLY_TO_FILE, filePath, templateName),
  },

  session: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.SESSION.LIST),
    save: (payload) => ipcRenderer.invoke(IPC_CHANNELS.SESSION.SAVE, payload),
    load: (id) => ipcRenderer.invoke(IPC_CHANNELS.SESSION.LOAD, id),
    delete: (id) => ipcRenderer.invoke(IPC_CHANNELS.SESSION.DELETE, id),
    update: (id, updates) => ipcRenderer.invoke(IPC_CHANNELS.SESSION.UPDATE, id, updates),
  },

  api: {
    onLog: (callback) => {
      const listener = (_event: any, log: ApiLog) => callback(log);
      ipcRenderer.on(IPC_CHANNELS.API.LOG_EVENT, listener);
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.API.LOG_EVENT, listener);
      };
    },
  },

  window: {
    minimize: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW.MINIMIZE),
    maximize: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW.MAXIMIZE),
    close: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW.CLOSE),
    getState: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW.GET_STATE),
  },

  onFileAnalysisStatus: (callback) => {
    const listener = (_event: any, status: FileAnalysisStatus) => callback(status);
    ipcRenderer.on(IPC_CHANNELS.FILE_ANALYSIS.STATUS_UPDATE, listener);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.FILE_ANALYSIS.STATUS_UPDATE, listener);
    };
  },

  onFileAnalysisRun: (callback) => {
    const listener = (_event: any, event: FileAnalysisRunEvent) => callback(event);
    ipcRenderer.on(IPC_CHANNELS.FILE_ANALYSIS.RUN_UPDATE, listener);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.FILE_ANALYSIS.RUN_UPDATE, listener);
    };
  },

  onChatMessage: (callback) => {
    const listener = (_event: any, message: ChatMessage) => callback(message);
    ipcRenderer.on(IPC_CHANNELS.CHAT.POST_UI_MESSAGE, listener);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.CHAT.POST_UI_MESSAGE, listener);
    };
  },
};

// Expose the API to the renderer process
try {
  contextBridge.exposeInMainWorld('electronAPI', electronAPI);
  if (process.env.NODE_ENV === 'development') {
    console.log('✅ Electron API initialized');
  }
} catch (error) {
  console.error('❌ Failed to expose electronAPI:', error);
}

export {};

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
