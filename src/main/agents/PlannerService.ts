/**
 * PlannerService
 *
 * Single Responsibility: Decides the next action for the agent to take.
 *
 * Input: AgentState + AgentContext
 * Output: PlannerDecision (structured JSON describing the next tool to call)
 *
 * This service NEVER generates natural language messages for the user.
 * It only produces structured decisions in JSON format.
 */

import type { AIService } from '../core/AIService';
import type { ToolCallRequest } from '../../shared/types';
import type { AgentState, AgentContext, PlannerDecision, PlannerStatus } from './types';
import { APP_CONFIG } from '../../shared/constants';

export class PlannerService {
  constructor(private aiService: AIService) {}

  /**
   * Generates the next action decision based on current agent state.
   *
   * @param state - Current agent state
   * @param context - Agent context with user request and project information
   * @returns PlannerDecision indicating what action to take next
   * @throws Error if AI generation fails or response is invalid
   */
  async decideNextAction(state: AgentState, context: AgentContext): Promise<PlannerDecision> {
    if (!this.aiService.isInitialized()) {
      throw new Error('AI service not initialized');
    }

    const prompt = this.buildPlannerPrompt(state, context);

    try {
      return await this._generateAndParseWithRecovery(
        { type: 'chat', model: state.model, prompt },
        (text) => this.parsePlannerResponse(text)
      );
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown planner error';
      throw new Error(`Planner failed: ${errorMessage}`);
    }
  }

  /**
   * Builds the complete prompt for the planner LLM.
   * Includes system instructions, conversation history, tool results, and file metadata.
   */
  private buildPlannerPrompt(state: AgentState, context: AgentContext): string {
    const plannerPrompt = context.plannerPrompt?.trim() || APP_CONFIG.AI.PROMPTS.DEFAULT_PLANNER;
    const parts: string[] = [plannerPrompt];

    // Add custom user instructions if provided
    if (context.systemPrompt && context.systemPrompt.trim()) {
      parts.push(`===USER CUSTOM INSTRUCTIONS===\n${context.systemPrompt.trim()}`);
    }

    // Add agent status
    parts.push(
      `===AGENT STATUS===\nCycle: ${state.cycle}\nCurrent Selection: [${context.selectedFiles.join(
        ', '
      )}]\nCRITICAL RULE: Do NOT add files already present in 'Current Selection'.`
    );

    // Add conversation history
    if (state.conversation.length > 0) {
      const historyText = state.conversation
        .map((msg) => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
        .join('\n\n');
      parts.push(`===CONVERSATION HISTORY===\n${historyText}`);
    }

    // Add file metadata context
    const fileMetadataContext = context.allFiles
      .filter((f) => !context.fileFilters[f.path]?.excludeLLM)
      .map((f) => `Path: ${f.path}\nMetadata: ${f.metadata}`)
      .join('\n\n');
    if (fileMetadataContext) {
      parts.push(`===FILE METADATA===\n${fileMetadataContext}`);
    }

    return parts.join('\n\n');
  }

  /**
   * Parses the planner's JSON response into a structured PlannerDecision.
   */
  private parsePlannerResponse(text: string): PlannerDecision {
    const parsed = JSON.parse(text);

    const normalizedStatus = typeof parsed.status === 'string' ? (parsed.status as PlannerStatus) : undefined;

    if (!normalizedStatus) {
      throw new Error('Planner response missing required status field');
    }

    const toolRequest = this.parseToolRequest(parsed.toolRequest);
    const filesToAdd = this.filterStringArray(parsed.filesToAdd);
    const filesToRemove = this.filterStringArray(parsed.filesToRemove);

    // Parse responseText structure
    let responseText: { forUser: string };

    if (parsed.responseText && typeof parsed.responseText === 'object') {
      const forUser = typeof parsed.responseText.forUser === 'string'
        ? parsed.responseText.forUser.trim()
        : '';

      if (!forUser) {
        throw new Error('Planner response missing required responseText.forUser field');
      }

      responseText = { forUser };
    } else {
      throw new Error('Planner response missing required responseText field');
    }

    return {
      status: normalizedStatus,
      toolRequest,
      responseText,
      filesToAdd,
      filesToRemove,
    };
  }

  /**
   * Parses a raw tool request object into a strongly-typed ToolCallRequest.
   */
  private parseToolRequest(raw: any): ToolCallRequest | undefined {
    if (!raw || typeof raw !== 'object') {
      return undefined;
    }

    const tool = raw.tool;

    if (tool === 'file_deep_analysis') {
      return {
        tool,
        task: typeof raw.task === 'string' ? raw.task : '',
        files: this.filterStringArray(raw.files),
      };
    }

    if (tool === 'question') {
      return {
        tool,
        question: typeof raw.question === 'string' ? raw.question : '',
        clarificationContext:
          typeof raw.clarificationContext === 'string' ? raw.clarificationContext : undefined,
      };
    }

    if (tool === 'end_chat') {
      return {
        tool,
        filesToAdd: this.filterStringArray(raw.filesToAdd),
        filesToRemove: this.filterStringArray(raw.filesToRemove),
      };
    }

    return undefined;
  }

  /**
   * Filters and validates an array of strings.
   */
  private filterStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return value
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  /**
   * Generates AI response with automatic JSON parsing error recovery.
   * If parsing fails, retries with error context to allow the AI to self-correct.
   *
   * @param initialOptions - Initial options for AI generation
   * @param parseFn - Function to parse the AI response text
   * @param maxRetries - Maximum number of recovery attempts (default: 1)
   * @returns Parsed result of type T
   * @throws Error if parsing fails after all retry attempts
   */
  private async _generateAndParseWithRecovery<T>(
    initialOptions: { type: 'chat'; model: string; prompt: string; responseSchema?: any },
    parseFn: (text: string) => T,
    maxRetries: number = 1
  ): Promise<T> {
    const totalAttempts = maxRetries + 1;
    let lastError: Error | undefined;
    let currentPrompt = initialOptions.prompt;

    for (let attempt = 0; attempt < totalAttempts; attempt++) {
      try {
        const result = await this.aiService.generateWithRetry(
          {
            ...initialOptions,
            prompt: currentPrompt,
          },
          APP_CONFIG.AI.MAX_RETRIES
        );

        if (!result.success) {
          throw new Error(result.error || 'AI generation failed');
        }

        // Try to parse the response
        return parseFn(result.text);
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // If this is the last attempt, throw the final error
        if (attempt === totalAttempts - 1) {
          throw new Error(
            `Failed to parse response after ${totalAttempts} attempts: ${lastError.message}`
          );
        }

        // Prepare recovery prompt for next attempt
        currentPrompt = `${initialOptions.prompt}

---
IMPORTANT: Your last response failed to parse with the following error. Please correct your response to be valid JSON.
Error: ${lastError.message}`;
      }
    }

    // This should never be reached due to the throw in the loop, but adding for safety
    throw new Error(
      `Failed to generate and parse response after ${totalAttempts} attempts: ${lastError?.message || 'Unknown error'}`
    );
  }
}
