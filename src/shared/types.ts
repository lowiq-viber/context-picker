// Update: Added file watcher offline change summary type for startup diff handling.
// Shared types across main, preload, and renderer processes

export interface FileItem {
  name: string;
  type: 'file';
  path: string;
  tokens: number;
  metadata: string;
  content: string;
}

export interface FolderItem {
  name: string;
  type: 'folder';
  children: FileTreeNode[];
}

export type FileTreeNode = FileItem | FolderItem;

export interface SyncFileMetadataRequest {
  absolutePath: string;
  relativePath: string;
}

export interface Template {
  id: number;
  name: string;
  description: string;
  prompt: string;
}

export interface FileState {
  template: string;
  synced: boolean;
}



export interface ChatMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
}

export interface FileFilters {
  excludeLLM: boolean;
  excludePanel: boolean;
  excludeSync: boolean;
}

export type FileSystemChangeType = 'add' | 'change' | 'unlink';

export interface FileSystemEventPayload {
  type: FileSystemChangeType;
  filePath: string;
}

export interface CanonicalProjectState {
  projectPath: string | null;
  fileTree: FileTreeNode[];
  fileStates: Record<string, FileState>;
  selectedFiles: string[];
  fileFilters: Record<string, Partial<FileFilters>>;
  lastUpdatedAt: string;
}

export interface PersistedProjectState extends CanonicalProjectState {
  fileHashes: Record<string, string>;
}

export type ProjectStateUpdateReason = 'initial' | 'reconcile' | 'filesystem' | 'manual';

export interface ProjectStateBroadcast {
  reason: ProjectStateUpdateReason;
  state: CanonicalProjectState;
  changedPaths?: string[];
}

export interface FileDeepAnalysisToolCallRequest {
  tool: 'file_deep_analysis';
  task: string;
  files: string[];
}

export interface QuestionToolCallRequest {
  tool: 'question';
  question: string;
  clarificationContext?: string;
}

export interface EndChatToolCallRequest {
  tool: 'end_chat';
  filesToAdd?: string[];
  filesToRemove?: string[];
}

export type ToolCallRequest =
  | FileDeepAnalysisToolCallRequest
  | QuestionToolCallRequest
  | EndChatToolCallRequest;

export type FileAnalysisDecision = 'include' | 'exclude';

export interface FileAnalysisResult {
  decision: FileAnalysisDecision;
  reason: string;
}

export interface FileAnalysisStatus {
  filePath: string;
  status: 'analyzing' | 'completed';
  result?: FileAnalysisResult;
}

export interface FileAnalysisRunEvent {
  runId: string;
  task: string;
  files: string[];
  status: 'created' | 'in_progress' | 'completed' | 'error';
  results?: Record<string, FileAnalysisResult>;
  currentFile?: string;
  error?: string;
  startedAt?: string;
  updatedAt?: string;
}

export interface ApiLog {
  id: string;
  timestamp: string;
  type: 'sync' | 'chat' | 'agent';
  model: string;
  request: AIGenerateOptions;
  response: AIGenerateResult;
  agentLog?: AgentLogEntry;
  rawRequest?: string;
  rawResponse?: string;
}

export interface SessionData {
  messages: ChatMessage[];
  files: string[];
}

export interface SessionMetadata {
  fileCount: number;
  totalTokens: number;
  messageCount: number;
  projectPath?: string;
  missingFiles?: string[];
}

export interface Session {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt?: string;
  chatMessages: ChatMessage[];
  selectedFiles: string[];
  metadata: SessionMetadata;
}

export interface SaveSessionRequest {
  name: string;
  description?: string;
  chatMessages: ChatMessage[];
  selectedFiles: string[];
  projectPath?: string;
  fileTokenMap: Record<string, number>;
}

export interface LoadSessionResult {
  session: Session;
  validFiles: string[];
  missingFiles: string[];
}

export interface AppState {
  fileTree: FileTreeNode[];
  templates: Template[];
  fileStates: Record<string, FileState>;
  selectedFiles: string[];
  chatMessages: ChatMessage[];
  fileFilters: Record<string, Partial<FileFilters>>;
  savedSession: SessionData | null;
  sessions: Session[];
  apiKey?: string;
  canonicalProjectState?: PersistedProjectState;
}

export interface AIGenerateOptions {
  type?: 'sync' | 'chat';
  model: string;
  prompt: string;
  systemInstruction?: string;
  responseSchema?: any;
}

export interface AIGenerateResult {
  text: string;
  success: boolean;
  error?: string;
}

export type LLMProviderFieldType = 'text' | 'password' | 'number' | 'checkbox' | 'select' | 'model-select';

export interface LLMProviderField {
  type: LLMProviderFieldType;
  configKey: string;
  label: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
}

export interface LLMProviderInfo {
  id: string;
  name: string;
  fields: LLMProviderField[];
}

export type AgentLoopStatus =
  | 'idle'
  | 'thinking'
  | 'acting'
  | 'waiting_for_user'
  | 'reporting'
  | 'completed'
  | 'error';

export type AgentLogLevel = 'info' | 'warning' | 'error';

export interface AgentStatusUpdate {
  status: AgentLoopStatus;
  detail?: string;
  cycle?: number;
  tool?: ToolCallRequest['tool'];
  timestamp?: string;
}

export interface AgentLogEntry {
  id: string;
  timestamp: string;
  level: AgentLogLevel;
  message: string;
  metadata?: Record<string, any>;
}

export type AgentResponseStatus =
  | 'completed'
  | 'awaiting_user'
  | 'awaiting_user_approval'
  | 'in_progress';

export interface AgentSelectionChange {
  file: string;
  action: 'add' | 'remove';
  cycle: number;
  source: 'planner' | 'tool';
  reason?: string;
}

export type AgentSelectionPreviewStatus = 'pending' | 'finalized' | 'cleared';

export interface AgentSelectionPreviewPayload {
  cycle: number;
  status: AgentSelectionPreviewStatus;
  pendingAdds: string[];
  pendingRemoves: string[];
  currentSelection: string[];
  plannerNotes: string[];
  selectionHistory: AgentSelectionChange[];
  timestamp: string;
  source?: 'planner' | 'tool';
}

export interface PendingFileAnalysisApproval {
  tool: 'file_deep_analysis';
  task: string;
  files: string[];
  summaryMessage: string;
  results: Record<string, FileAnalysisResult>;
}

export interface AgentResponse {
  status: AgentResponseStatus;
  messages: ChatMessage[];
  filesToAdd: string[];
  filesToRemove: string[];
  followUpQuestion?: string;
  cycle?: number;
  pendingFileAnalysisApproval?: PendingFileAnalysisApproval;
}
