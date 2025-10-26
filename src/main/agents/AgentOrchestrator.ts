/**
 * AgentOrchestrator
 *
 * Responsibility: Orchestrates the entire agent execution loop.
 *
 * This is the "conductor" that coordinates PlannerService and ToolExecutorService
 * to complete the autonomous agent cycle.
 *
 * The orchestrator:
 * 1. Manages AgentState throughout the loop
 * 2. Calls PlannerService to decide next action
 * 3. Calls ToolExecutorService to execute tools
 * 4. Handles state transitions and event emissions
 */

import type { WindowManager } from '../core/WindowManager';
import type {
  ChatMessage,
  AgentResponse,
  QuestionToolCallRequest,
  EndChatToolCallRequest,
  ToolCallRequest,
  AgentStatusUpdate,
  AgentLogLevel,
  AgentSelectionPreviewPayload,
  FileDeepAnalysisToolCallRequest,
} from '../../shared/types';
import type { AgentState, AgentContext, ToolExecutionRequest } from './types';
import { PlannerService } from './PlannerService';
import { ToolExecutorService } from './ToolExecutorService';
import { describeToolCall, formatQuestionToolMessage } from './tools';
import { APP_CONFIG } from '../../shared/constants';
import { IPC_CHANNELS } from '../../shared/ipc-channels';

const MAX_AGENT_CYCLES = 12;

/**
 * AgentOrchestrator coordinates all agent components to execute the autonomous loop.
 */
export class AgentOrchestrator {
  constructor(
    private plannerService: PlannerService,
    private toolExecutorService: ToolExecutorService,
    private windowManager: WindowManager
  ) {}

  /**
   * Executes the autonomous agent loop.
   *
   * The loop continues until one of the following conditions:
   * 1. Planner decides to finish (status: 'finish')
   * 2. Planner needs user input (status: 'await_user')
   * 3. Maximum cycles reached
   * 4. An error occurs
   *
   * @param context - Agent context with user request and project information
   * @returns AgentResponse with final messages and file changes
   */
  async execute(context: AgentContext): Promise<AgentResponse> {
    const model = context.model || APP_CONFIG.AI.DEFAULT_CHAT_MODEL;

    // Initialize agent state
    const state: AgentState = {
      model,
      conversation: [
        ...context.conversationHistory,
        { role: 'user', content: context.message },
      ],
      newMessages: [],
      toolResults: {},
      plannerNotes: [],
      initialSelection: new Set(context.selectedFiles),
      currentSelection: new Set(context.selectedFiles),
      pendingAdds: new Set<string>(),
      pendingRemoves: new Set<string>(),
      selectionHistory: [],
      cycle: 0,
      maxCycles: MAX_AGENT_CYCLES,
    };

    this.emitAgentLog('Agent loop started', 'info', { cycle: state.cycle });
    this.emitAgentStatus({ status: 'thinking', detail: 'Agent loop started', cycle: 1 });

    // Main agent loop
    while (state.cycle < state.maxCycles) {
      state.cycle += 1;
      this.emitAgentStatus({ status: 'thinking', cycle: state.cycle });

      // STEP 1: Call PlannerService to decide next action
      let decision;
      try {
        decision = await this.plannerService.decideNextAction(state, context);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown planner error';
        this.emitSystemMessage(`⚠️ 에이전트 실행 중 오류가 발생했습니다.`);
        this.emitAgentStatus({
          status: 'error',
          detail: errorMessage,
          cycle: state.cycle,
        });
        this.emitAgentLog('Planner generation or parsing failed', 'error', {
          cycle: state.cycle,
          error: errorMessage,
        });
        throw new Error(errorMessage);
      }

      this.emitAgentLog('Planner decision received', 'info', {
        cycle: state.cycle,
        status: decision.status,
        tool: decision.toolRequest?.tool ?? 'none',
        toolDescription: describeToolCall(decision.toolRequest),
      });

      // Update selection intent
      this.applySelectionIntent(state, context, decision.filesToAdd, decision.filesToRemove, 'planner');

      // Handle user-facing message
      const userMessage = decision.responseText.forUser;
      if (decision.status === 'await_user' || decision.status === 'finish') {
        this.appendAssistantMessage(userMessage, state);
      }

      // STEP 2: Handle different planner statuses
      if (decision.status === 'continue') {
        const continueResponse = await this.handleContinue(state, context, decision.toolRequest);
        if (continueResponse) {
          return continueResponse;
        }
        continue;
      }

      if (decision.status === 'await_user') {
        return this.handleAwaitUser(state, decision.toolRequest);
      }

      if (decision.status === 'finish') {
        return await this.handleFinish(state, context, decision.toolRequest);
      }
    }

    // Maximum cycles exceeded
    this.emitSystemMessage(`⚠️ 최대 반복 횟수를 초과했습니다.`);
    this.emitAgentStatus({
      status: 'error',
      detail: 'Max agent cycles exceeded',
      cycle: MAX_AGENT_CYCLES,
    });
    this.emitAgentLog('Agent loop exceeded maximum cycle count', 'error', {
      maxCycles: MAX_AGENT_CYCLES,
    });

    throw new Error(`Agent loop exceeded maximum of ${MAX_AGENT_CYCLES} cycles without finishing`);
  }

  /**
   * Handles 'continue' status: executes the tool and continues the loop.
   */
  private async handleContinue(
    state: AgentState,
    context: AgentContext,
    toolRequest?: ToolCallRequest
  ): Promise<AgentResponse | undefined> {
    if (!toolRequest) {
      this.emitAgentLog('Planner returned continue without a tool request', 'warning', {
        cycle: state.cycle,
      });
      return;
    }

    const toolName = toolRequest.tool;

    this.emitSystemMessage(`⚙️ ${toolName} 도구를 실행합니다...`);
    this.emitAgentStatus({ status: 'acting', cycle: state.cycle, tool: toolName });

    // STEP 3: Call ToolExecutorService
    const executionRequest: ToolExecutionRequest = {
      toolRequest,
      context,
      model: state.model,
      toolResults: state.toolResults,
    };

    const executionResult = await this.toolExecutorService.executeTool(executionRequest);

    state.toolResults = executionResult.updatedToolResults;

    if (!executionResult.success) {
      throw new Error(`Tool execution failed: ${executionResult.error || 'Unknown error'}`);
    }

    const isFileAnalysisTool = toolRequest.tool === 'file_deep_analysis';

    if (!isFileAnalysisTool && (executionResult.filesToAdd?.length || executionResult.filesToRemove?.length)) {
      this.applySelectionIntent(
        state,
        context,
        executionResult.filesToAdd,
        executionResult.filesToRemove,
        'tool'
      );
    }

    this.emitAgentStatus({
      status: 'reporting',
      cycle: state.cycle,
      tool: toolName,
    });

    // If file_deep_analysis requires user approval, pause loop and return response
    if (isFileAnalysisTool) {
      this.emitAgentStatus({
        status: 'waiting_for_user',
        cycle: state.cycle,
        tool: toolName,
        detail: '파일 분석 결과 확인 필요',
      });

      this.emitAgentLog('Awaiting user approval for file analysis results', 'info', {
        cycle: state.cycle,
        tool: toolName,
      });

      const analysisResults = executionResult.analysisResults ?? {};
      const filesToAdd = Object.entries(analysisResults)
        .filter(([, result]) => result.decision === 'include')
        .map(([file]) => file);
      const filesToRemove = Object.entries(analysisResults)
        .filter(([, result]) => result.decision === 'exclude')
        .map(([file]) => file);

      return {
        status: 'awaiting_user_approval',
        messages: state.newMessages,
        filesToAdd,
        filesToRemove,
        cycle: state.cycle,
        pendingFileAnalysisApproval: {
          tool: 'file_deep_analysis',
          task: (toolRequest as FileDeepAnalysisToolCallRequest).task,
          files: (toolRequest as FileDeepAnalysisToolCallRequest).files,
          summaryMessage: executionResult.summaryMessage ?? '',
          results: analysisResults,
        },
      };
    }

    // Add tool result to conversation
    if (executionResult.summaryMessage) {
      this.appendToolMessage(executionResult.summaryMessage, state);
    }

    return undefined;
  }

  /**
   * Handles 'await_user' status: returns response with follow-up question.
   */
  private handleAwaitUser(
    state: AgentState,
    toolRequest: ToolCallRequest | undefined
  ): AgentResponse {
    const questionRequest = this.ensureQuestionTool(toolRequest);

    this.emitAgentStatus({
      status: 'waiting_for_user',
      cycle: state.cycle,
      tool: 'question',
    });
    this.emitAgentLog('Awaiting user input', 'info', { cycle: state.cycle });

    this.emitSelectionPreview(
      state,
      state.pendingAdds.size > 0 || state.pendingRemoves.size > 0 ? 'finalized' : 'cleared',
      'planner'
    );

    return {
      status: 'awaiting_user',
      messages: state.newMessages,
      filesToAdd: Array.from(state.pendingAdds),
      filesToRemove: Array.from(state.pendingRemoves),
      followUpQuestion: questionRequest.question,
      cycle: state.cycle,
    };
  }

  /**
   * Handles 'finish' status: finalizes state and returns.
   */
  private async handleFinish(
    state: AgentState,
    context: AgentContext,
    toolRequest: ToolCallRequest | undefined
  ): Promise<AgentResponse> {
    const endChatRequest = this.ensureEndChatTool(toolRequest);

    this.emitAgentStatus({ status: 'reporting', cycle: state.cycle, tool: 'end_chat' });

    // Merge file changes from end_chat request
    this.applySelectionIntent(state, context, endChatRequest.filesToAdd, endChatRequest.filesToRemove, 'planner');

    this.emitAgentStatus({ status: 'completed', cycle: state.cycle, tool: 'end_chat' });
    this.emitAgentLog('Agent loop completed', 'info', { cycle: state.cycle });

    this.emitSelectionPreview(
      state,
      state.pendingAdds.size > 0 || state.pendingRemoves.size > 0 ? 'finalized' : 'cleared',
      'planner'
    );

    return {
      status: 'completed',
      messages: state.newMessages,
      filesToAdd: Array.from(state.pendingAdds),
      filesToRemove: Array.from(state.pendingRemoves),
      cycle: state.cycle,
    };
  }

  /**
   * Appends an assistant message to both conversation and newMessages.
   */
  private appendAssistantMessage(content: string | undefined, state: AgentState): void {
    const trimmed = content?.trim();
    if (!trimmed) {
      return;
    }
    const message: ChatMessage = {
      role: 'assistant',
      content: trimmed,
    };
    state.conversation.push(message);
    state.newMessages.push(message);
  }

  /**
   * Appends a tool message to both conversation and newMessages.
   */
  private appendToolMessage(content: string | undefined, state: AgentState): void {
    const trimmed = content?.trim();
    if (!trimmed) {
      return;
    }
    const message: ChatMessage = {
      role: 'tool',
      content: trimmed,
    };
    state.conversation.push(message);
    state.newMessages.push(message);
  }

  /**
   * Applies selection changes to agent state and keeps pending diffs in sync.
   */
  private applySelectionIntent(
    state: AgentState,
    context: AgentContext,
    adds?: string[],
    removes?: string[],
    source: 'planner' | 'tool' = 'planner'
  ): void {
    const appliedFiles = new Set<string>();

    if (adds?.length) {
      adds.forEach((file) => {
        const normalized = file?.trim();
        if (!normalized) {
          return;
        }
        appliedFiles.add(normalized);

        state.currentSelection.add(normalized);

        // Update pending diffs relative to the initial baseline
        state.pendingRemoves.delete(normalized);
        if (!state.initialSelection.has(normalized)) {
          state.pendingAdds.add(normalized);
        } else {
          state.pendingAdds.delete(normalized);
        }
      });
    }

    if (removes?.length) {
      removes.forEach((file) => {
        const normalized = file?.trim();
        if (!normalized) {
          return;
        }
        appliedFiles.add(normalized);

        state.currentSelection.delete(normalized);

        if (!state.initialSelection.has(normalized)) {
          state.pendingAdds.delete(normalized);
        } else {
          state.pendingRemoves.add(normalized);
        }
      });
    }

    if (appliedFiles.size > 0) {
      context.selectedFiles = Array.from(state.currentSelection);
      this.emitSelectionPreview(state, 'pending', source);
    }
  }

  /**
   * Type guard: ensures toolRequest is a question request.
   */
  private ensureQuestionTool(toolRequest?: ToolCallRequest): QuestionToolCallRequest {
    if (!toolRequest || toolRequest.tool !== 'question') {
      throw new Error('Planner must request question tool for await_user status');
    }
    if (!toolRequest.question?.trim()) {
      throw new Error('question tool requires a non-empty question');
    }
    return toolRequest;
  }

  /**
   * Type guard: ensures toolRequest is an end_chat request.
   */
  private ensureEndChatTool(toolRequest?: ToolCallRequest): EndChatToolCallRequest {
    if (!toolRequest || toolRequest.tool !== 'end_chat') {
      throw new Error('Planner must request end_chat tool for finish status');
    }
    return toolRequest;
  }

  private emitSelectionPreview(
    state: AgentState,
    status: AgentSelectionPreviewPayload['status'] = 'pending',
    source?: 'planner' | 'tool'
  ): void {
    if (!this.windowManager.isMainWindowAvailable()) {
      return;
    }

    const payload: AgentSelectionPreviewPayload = {
      cycle: state.cycle,
      status,
      pendingAdds: Array.from(state.pendingAdds),
      pendingRemoves: Array.from(state.pendingRemoves),
      currentSelection: Array.from(state.currentSelection),
      plannerNotes: state.plannerNotes.slice(-10),
      selectionHistory: state.selectionHistory.slice(-25),
      timestamp: new Date().toISOString(),
      source,
    };

    this.windowManager.sendToRenderer(IPC_CHANNELS.AGENT.SELECTION_PREVIEW, payload);
  }

  /**
   * Emits agent status update to the renderer.
   */
  private emitAgentStatus(update: AgentStatusUpdate): void {
    if (this.windowManager.isMainWindowAvailable()) {
      this.windowManager.sendToRenderer(IPC_CHANNELS.AGENT.STATUS_UPDATE, {
        ...update,
        timestamp: new Date().toISOString(),
      });
    }
  }

  /**
   * Emits agent log event to the renderer.
   */
  private emitAgentLog(
    message: string,
    level: AgentLogLevel = 'info',
    metadata?: Record<string, unknown>
  ): void {
    if (!this.windowManager.isMainWindowAvailable()) {
      return;
    }

    this.windowManager.sendToRenderer(IPC_CHANNELS.AGENT.LOG_EVENT, {
      id: this.generateRunId(),
      timestamp: new Date().toISOString(),
      level,
      message,
      metadata,
    });
  }

  /**
   * Emits a system message to the renderer for UI display.
   */
  private emitSystemMessage(content: string): void {
    if (!this.windowManager.isMainWindowAvailable()) {
      return;
    }

    const message: ChatMessage = {
      role: 'system',
      content,
    };

    this.windowManager.sendToRenderer(IPC_CHANNELS.CHAT.POST_UI_MESSAGE, message);
  }

  /**
   * Generates a unique run ID for tracking.
   */
  private generateRunId(): string {
    return `run-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}
