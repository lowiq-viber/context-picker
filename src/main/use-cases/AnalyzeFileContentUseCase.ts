import { SchemaType } from '@google/generative-ai';
import type { AIService } from '../core/AIService';
import type { FileSystemService } from '../core/FileSystemService';
import { APP_CONFIG } from '../../shared/constants';
import type { FileAnalysisResult } from '../../shared/types';

interface AnalyzeParams {
  absolutePath: string;
  relativePath: string;
  task: string;
  model: string;
}

/**
 * AnalyzeFileContentUseCase - Executes deep file analysis via AI tool
 * Reads file content and asks the AI to judge include/exclude decisions.
 */
export class AnalyzeFileContentUseCase {
  constructor(private aiService: AIService, private fileSystemService: FileSystemService) {}

  async execute(params: AnalyzeParams): Promise<FileAnalysisResult> {
    if (!this.aiService.isInitialized()) {
      throw new Error('AI service not initialized');
    }

    const fileContent = await this.fileSystemService.readFile(params.absolutePath);
    if (fileContent === null) {
      throw new Error(`File not found: ${params.absolutePath}`);
    }
    const initialPrompt = this.buildCompletePrompt(params.task, params.relativePath, fileContent);
    const maxRetries = 2;
    let lastError: Error | undefined;
    let currentPrompt = initialPrompt;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const result = await this.aiService.generateWithRetry(
          {
            type: 'chat',
            model: params.model || APP_CONFIG.AI.DEFAULT_CHAT_MODEL,
            prompt: currentPrompt,
            responseSchema: this.buildResponseSchema(),
          },
          APP_CONFIG.AI.MAX_RETRIES
        );

        if (!result.success) {
          throw new Error(result.error || 'Failed to analyze file content');
        }

        // Try to parse the response
        return this.parseResponse(result.text);
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // If this is the last attempt, throw the final error
        if (attempt === maxRetries - 1) {
          throw new Error(
            `Failed to parse file analysis response after ${maxRetries} attempts: ${lastError.message}`
          );
        }

        // Prepare recovery prompt for next attempt
        currentPrompt = `${initialPrompt}

---
IMPORTANT: Your last response failed to parse with the following error. Please correct your response to be valid JSON.
Error: ${lastError.message}`;
      }
    }

    // This should never be reached due to the throw in the loop, but adding for safety
    throw new Error(
      `Failed to analyze file content after ${maxRetries} attempts: ${lastError?.message || 'Unknown error'}`
    );
  }

  private buildCompletePrompt(task: string, relativePath: string, content: string): string {
    const systemInstructions = [
      'You are a precise file inspector.',
      'Decide whether the provided file meets the task instruction.',
      'Respond ONLY with JSON: {"decision": "include" | "exclude", "reason": "<short rationale>"}',
      'Keep the reason brief (max 2 sentences) and reference concrete evidence from the file.',
      'If uncertain or the task is not satisfied, respond with {"decision": "exclude", "reason": "..."} and explain why.',
    ].join(' ');

    const contextPrompt = `Task: ${task}

File Path: ${relativePath}

File Content:
${content}`;

    return `${systemInstructions}\n\n${contextPrompt}`;
  }

  private buildResponseSchema(): any {
    return {
      type: SchemaType.OBJECT,
      properties: {
        decision: {
          type: SchemaType.STRING,
          enum: ['include', 'exclude'],
        },
        reason: {
          type: SchemaType.STRING,
        },
      },
      required: ['decision', 'reason'],
    };
  }

  private parseResponse(text: string): FileAnalysisResult {
    const parsed = JSON.parse(text);
    const decision = parsed.decision;
    const reason = typeof parsed.reason === 'string' ? parsed.reason.trim() : '';

    if ((decision === 'include' || decision === 'exclude') && reason.length > 0) {
      return {
        decision,
        reason,
      };
    }
    throw new Error('Invalid tool response format');
  }
}
