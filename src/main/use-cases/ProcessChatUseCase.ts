/**
 * ProcessChatUseCase - Entry point for chat processing
 *
 * This use case serves as a thin adapter layer between the IPC handler
 * and the AgentOrchestrator. It transforms the incoming request into
 * an AgentContext and delegates execution to the orchestrator.
 *
 * Responsibility: Request/response transformation only.
 * Business logic: Delegated to AgentOrchestrator.
 */

import type {
  FileItem,
  ChatMessage,
  FileFilters,
  AgentResponse,
} from '../../shared/types';
import type { AgentContext } from '../agents/types';
import { AgentOrchestrator } from '../agents/AgentOrchestrator';
import { APP_CONFIG } from '../../shared/constants';

/**
 * Request structure from the IPC layer.
 */
interface ChatRequest {
  message: string;
  allFiles: FileItem[];
  selectedFiles: string[];
  fileFilters: Record<string, Partial<FileFilters>>;
  conversationHistory: ChatMessage[];
  model: string;
  projectPath?: string | null;
  systemPrompt?: string;
  plannerPrompt?: string;
  finalPrompt?: string;
}

/**
 * ProcessChatUseCase orchestrates the autonomous agent loop.
 */
export class ProcessChatUseCase {
  constructor(private agentOrchestrator: AgentOrchestrator) {}

  /**
   * Executes the chat processing by delegating to AgentOrchestrator.
   *
   * @param request - Incoming chat request from IPC
   * @returns AgentResponse with messages and file changes
   */
  async execute(request: ChatRequest): Promise<AgentResponse> {
    // Transform request into AgentContext
    const context: AgentContext = {
      message: request.message,
      allFiles: request.allFiles,
      selectedFiles: request.selectedFiles,
      fileFilters: request.fileFilters,
      conversationHistory: request.conversationHistory,
      model: request.model || APP_CONFIG.AI.DEFAULT_CHAT_MODEL,
      projectPath: request.projectPath,
      systemPrompt: request.systemPrompt,
      plannerPrompt: request.plannerPrompt,
      finalPrompt: request.finalPrompt,
    };

    // Delegate to orchestrator
    return await this.agentOrchestrator.execute(context);
  }
}
