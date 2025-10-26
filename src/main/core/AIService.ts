import type { Anthropic } from '@anthropic-ai/sdk';
import { BrowserWindow } from 'electron';
import type { ApiLog, AIGenerateOptions, AIGenerateResult } from '../../shared/types';
import { IPC_CHANNELS } from '../../shared/ipc-channels';
import { ApiService } from '../llm-providers/core/api/ApiService';

/**
 * AIService - Adapter over clin's ApiService to orchestrate provider-agnostic LLM calls.
 */
export class AIService {
  private apiService: ApiService;
  private apiKey: string | null;
  private activeSyncControllers: Map<string, AbortController> = new Map();

  constructor(apiService: ApiService) {
    this.apiService = apiService;
    this.apiKey = this.apiService.getApiConfiguration().apiKey || null;
  }

  isInitialized(): boolean {
    return true;
  }

  async generateContent(options: AIGenerateOptions): Promise<AIGenerateResult> {
    return this.generateWithRetry(options);
  }

  async generateWithRetry(
    options: AIGenerateOptions,
    maxRetries: number = 3,
    abortSignal?: AbortSignal
  ): Promise<AIGenerateResult> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // Check if aborted
        if (abortSignal?.aborted) {
          throw new Error('Generation cancelled');
        }

        // Refresh API key in case it has changed via UI updates.
        const config = this.apiService.getApiConfiguration();
        this.apiKey = config.apiKey || null;

        if (options.model && config.apiModelId !== options.model) {
          this.apiService.setSetting('apiModelId', options.model);
        }
        if (!config.apiProvider) {
          this.apiService.setSetting('apiProvider', 'gemini');
        }

        // Use 'sync' modelType for sync operations, 'chat' for everything else
        const modelType = options.type === 'sync' ? 'sync' : 'chat';
        const handler = this.apiService.createMessageHandler(modelType);
        const systemPrompt = options.systemInstruction || 'You are a helpful assistant.';
        const messages: Anthropic.Messages.MessageParam[] = [
          {
            role: 'user',
            content: [{ type: 'text', text: options.prompt }],
          },
        ];

        const stream = handler.createMessage(systemPrompt, messages, abortSignal);
        let fullText = '';

        for await (const chunk of stream) {
          // Check if aborted during streaming
          if (abortSignal?.aborted) {
            throw new Error('Generation cancelled');
          }

          if (chunk.type === 'text') {
            fullText += chunk.text;
          }
        }

        const result: AIGenerateResult = {
          text: this.cleanJsonResponse(fullText),
          success: true,
        };
        this.logApiCall(options, result, { rawResponse: fullText });
        return result;
      } catch (error: any) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // If cancelled, throw immediately without retry
        if (
          abortSignal?.aborted ||
          error.message === 'Generation cancelled' ||
          error.message === 'Request cancelled' ||
          error.message === 'Operation cancelled' ||
          error.message === 'Delay cancelled'
        ) {
          throw new Error('동기화가 취소되었습니다.');
        }

        console.error('AI generation error:', lastError);
        if (attempt < maxRetries) {
          // Check if cancelled before retrying
          if (abortSignal?.aborted) {
            throw new Error('동기화가 취소되었습니다.');
          }

          try {
            await this.delay(1000 * attempt, abortSignal);
          } catch (delayError) {
            // Delay was cancelled, throw cancellation error
            throw new Error('동기화가 취소되었습니다.');
          }
        }
      }
    }

    const result: AIGenerateResult = {
      text: '',
      success: false,
      error: lastError?.message || 'Unknown error occurred',
    };
    this.logApiCall(options, result, { rawResponse: lastError?.message });
    return result;
  }

  private cleanJsonResponse(text: string): string {
    let cleaned = text.trim();

    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.substring(7);
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.substring(3);
    }

    if (cleaned.endsWith('```')) {
      cleaned = cleaned.substring(0, cleaned.length - 3);
    }

    return cleaned.trim();
  }

  private delay(ms: number, abortSignal?: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      // If already aborted, reject immediately
      if (abortSignal?.aborted) {
        reject(new Error('Delay cancelled'));
        return;
      }

      const timeoutId = setTimeout(resolve, ms);

      // Listen for abort signal
      if (abortSignal) {
        const abortHandler = () => {
          clearTimeout(timeoutId);
          reject(new Error('Delay cancelled'));
        };
        abortSignal.addEventListener('abort', abortHandler, { once: true });
      }
    });
  }

  private logApiCall(
    options: AIGenerateOptions,
    result: AIGenerateResult,
    raw?: { rawRequest?: string; rawResponse?: string }
  ): void {
    const mainWindow = BrowserWindow.getAllWindows()[0];
    if (!mainWindow) {
      return;
    }

    const logEntry: ApiLog = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      timestamp: new Date().toLocaleTimeString(),
      type: options.type ?? 'chat',
      model: options.model,
      request: options,
      response: result,
      rawRequest: raw?.rawRequest ?? options.prompt,
      rawResponse: raw?.rawResponse,
    };

    mainWindow.webContents.send(IPC_CHANNELS.API.LOG_EVENT, logEntry);
  }

  static createResponseSchema(schema: any): any {
    return schema;
  }

  getApiKey(): string | null {
    return this.apiService.getApiConfiguration().apiKey || null;
  }

  /**
   * Register an abort controller for a file sync operation
   */
  registerSyncController(filePath: string, controller: AbortController): void {
    this.activeSyncControllers.set(filePath, controller);
  }

  /**
   * Cancel a file sync operation
   */
  cancelSync(filePath: string): boolean {
    const controller = this.activeSyncControllers.get(filePath);
    if (controller) {
      controller.abort();
      this.activeSyncControllers.delete(filePath);
      return true;
    }
    return false;
  }

  /**
   * Clean up completed sync operation
   */
  cleanupSyncController(filePath: string): void {
    this.activeSyncControllers.delete(filePath);
  }
}
