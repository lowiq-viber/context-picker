/**
 * Agent Architecture Types
 *
 * This file contains core types for the modular agent architecture
 * following SOLID principles, particularly Single Responsibility Principle (SRP).
 */

import type {
  FileItem,
  ChatMessage,
  FileFilters,
  ToolCallRequest,
  FileAnalysisResult,
  AgentSelectionChange,
} from '../../shared/types';

/**
 * Represents the current state of the agent during execution.
 * This is the primary data structure passed between agent components.
 */
export interface AgentState {
  /** The model name to use for AI generation */
  model: string;

  /** Complete conversation history including user, assistant, tool messages */
  conversation: ChatMessage[];

  /** New messages generated during this agent session */
  newMessages: ChatMessage[];

  /** Results from tool executions, keyed by file path */
  toolResults: ToolResultMap;

  /** Notes from planner decisions for context building */
  plannerNotes: string[];

  /** Snapshot of the initial selection at loop start */
  initialSelection: Set<string>;

  /** Current working selection including incremental planner updates */
  currentSelection: Set<string>;

  /** Files pending addition to selection */
  pendingAdds: Set<string>;

  /** Files pending removal from selection */
  pendingRemoves: Set<string>;

  /** Historical log of selection changes applied during the run */
  selectionHistory: AgentSelectionChange[];

  /** Current cycle count */
  cycle: number;

  /** Maximum allowed cycles */
  maxCycles: number;
}

/**
 * Configuration and context required to initialize and run the agent.
 */
export interface AgentContext {
  /** User's chat message */
  message: string;

  /** All available files in the project */
  allFiles: FileItem[];

  /** Currently selected file paths */
  selectedFiles: string[];

  /** Filters applied to files */
  fileFilters: Record<string, Partial<FileFilters>>;

  /** Previous conversation history */
  conversationHistory: ChatMessage[];

  /** AI model to use */
  model: string;

  /** Absolute path to the project directory */
  projectPath?: string | null;

  /** Custom system prompt from user */
  systemPrompt?: string;

  /** Custom planner prompt template */
  plannerPrompt?: string;

  /** Custom final response prompt template */
  finalPrompt?: string;
}

/**
 * Status values for planner decisions.
 * - continue: Agent should continue with tool execution
 * - await_user: Agent needs user input to proceed
 * - finish: Agent has completed the task
 */
export type PlannerStatus = 'continue' | 'await_user' | 'finish';

/**
 * Decision made by the PlannerService about the next action.
 */
export interface PlannerDecision {
  /** Status indicating what the agent should do next */
  status: PlannerStatus;

  /** Tool to execute (required for continue/await_user/finish) */
  toolRequest?: ToolCallRequest;

  /** Structured response text for user and agent */
  responseText: {
    /** Message to show the user (required) */
    forUser: string;
    /** Internal notes for building context (optional, not shown to user directly) */
    forAgent?: string;
  };

  /** Files to add to selection */
  filesToAdd: string[];

  /** Files to remove from selection */
  filesToRemove: string[];
}

/**
 * Map of file paths to their analysis results.
 */
export type ToolResultMap = Record<string, FileAnalysisResult>;

/**
 * Captures a single selection change for auditability.
 */
/**
 * Request structure for tool execution.
 */
export interface ToolExecutionRequest {
  /** The tool call to execute */
  toolRequest: ToolCallRequest;

  /** Current agent context */
  context: AgentContext;

  /** Current model being used */
  model: string;

  /** Current tool results map */
  toolResults: ToolResultMap;
}

/**
 * Result returned after tool execution.
 */
export interface ToolExecutionResult {
  /** Whether the execution was successful */
  success: boolean;

  /** Summary message to add to conversation (for continue status) */
  summaryMessage?: string;

  /** Files the tool recommends adding to context */
  filesToAdd?: string[];

  /** Files the tool recommends removing from context */
  filesToRemove?: string[];

  /** Additional planner notes derived from tool execution */
  notes?: string[];

  /** Structured per-file results from the tool execution */
  analysisResults?: ToolResultMap;

  /** Updated tool results map */
  updatedToolResults: ToolResultMap;

  /** Error message if execution failed */
  error?: string;
}
