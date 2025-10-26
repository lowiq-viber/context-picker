// Update: Added initial sync channel for offline change reporting on startup.
// IPC channel definitions for type-safe communication
// Following Interface Segregation Principle - grouped by functionality

export const IPC_CHANNELS = {
  // State broadcast channels (Main -> Renderer)
  STATE: {
    INITIAL: 'state:initial',
    UPDATED: 'state:updated',
  },

  // Renderer-triggered actions (Renderer -> Main)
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

  // File System Operations
  FILE_SYSTEM: {
    LOAD_PROJECT: 'file-system:load-project',
    READ_FILE: 'file-system:read-file',
    WRITE_FILE: 'file-system:write-file',
    GET_FILE_TREE: 'file-system:get-file-tree',
  },

  // Storage Operations
  STORAGE: {
    GET: 'storage:get',
    SET: 'storage:set',
    DELETE: 'storage:delete',
    CLEAR: 'storage:clear',
  },

  // AI Service Operations
  AI: {
    GENERATE_CONTENT: 'ai:generate-content',
    SYNC_FILE_METADATA: 'ai:sync-file-metadata',
    CANCEL_SYNC: 'ai:cancel-sync',
    PROCESS_CHAT: 'ai:process-chat',
  },

  // LLM Configuration Operations
  LLM: {
    GET_CONFIG: 'llm:get-config',
    SET_CONFIG: 'llm:set-config',
    UPDATE_CONFIG: 'llm:update-config',
    GET_PROVIDERS: 'llm:get-providers',
    REFRESH_MODELS: 'llm:refresh-models',
    GET_MODEL_INFO: 'llm:get-model-info',
  },

  // API Log Event
  API: {
    LOG_EVENT: 'api:log-event',
  },

  // Agent loop events
  AGENT: {
    STATUS_UPDATE: 'agent:status-update',
    LOG_EVENT: 'agent:log-event',
    SELECTION_PREVIEW: 'agent:selection-preview',
  },

  // Chat UI message events
  CHAT: {
    POST_UI_MESSAGE: 'chat:post-ui-message',
  },

  // File Analysis Status Updates
  FILE_ANALYSIS: {
    STATUS_UPDATE: 'file-analysis:status-update',
    RUN_UPDATE: 'file-analysis:run-update',
  },

  // Template Operations
  TEMPLATES: {
    GET_ALL: 'templates:get-all',
    CREATE: 'templates:create',
    UPDATE: 'templates:update',
    DELETE: 'templates:delete',
    APPLY_TO_ALL: 'templates:apply-to-all',
    APPLY_TO_FILE: 'templates:apply-to-file',
  },

  // Session Operations
  SESSION: {
    LIST: 'session:list',
    SAVE: 'session:save',
    LOAD: 'session:load',
    DELETE: 'session:delete',
    UPDATE: 'session:update',
  },

  // Window Operations
  WINDOW: {
    MINIMIZE: 'window:minimize',
    MAXIMIZE: 'window:maximize',
    CLOSE: 'window:close',
    GET_STATE: 'window:get-state',
  },
} as const;

export type IpcChannels = typeof IPC_CHANNELS;
