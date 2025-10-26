/**
 * ToolExecutorService
 *
 * Single Responsibility: Executes tools requested by the planner.
 *
 * Input: ToolExecutionRequest (tool name + arguments)
 * Output: ToolExecutionResult (success/failure + results)
 *
 * This service NEVER calls LLM directly. It dispatches to the appropriate
 * tool implementation (e.g., file analysis use case) and returns structured results.
 */

import * as path from 'path';
import type { WindowManager } from '../core/WindowManager';
import type { AnalyzeFileContentUseCase } from '../use-cases/AnalyzeFileContentUseCase';
import type {
  FileDeepAnalysisToolCallRequest,
  FileAnalysisStatus,
  FileAnalysisRunEvent,
  AgentLogLevel,
} from '../../shared/types';
import type { ToolExecutionRequest, ToolExecutionResult, ToolResultMap } from './types';
import { IPC_CHANNELS } from '../../shared/ipc-channels';

export class ToolExecutorService {
  constructor(
    private analyzeFileContentUseCase: AnalyzeFileContentUseCase,
    private windowManager: WindowManager
  ) {}

  /**
   * Executes a tool request and returns the result.
   * Currently only supports 'file_deep_analysis' tool.
   *
   * @param request - The tool execution request
   * @returns ToolExecutionResult with success status and results
   */
  async executeTool(request: ToolExecutionRequest): Promise<ToolExecutionResult> {
    const { toolRequest, context, model } = request;

    switch (toolRequest.tool) {
      case 'file_deep_analysis':
        return await this.handleFileDeepAnalysis({
          ...request,
          toolRequest: toolRequest as FileDeepAnalysisToolCallRequest,
        });
      default:
        return {
          success: false,
          error: `Unsupported tool: ${toolRequest.tool}`,
          updatedToolResults: { ...request.toolResults },
        };
    }
  }

  private async handleFileDeepAnalysis(
    request: ToolExecutionRequest & { toolRequest: FileDeepAnalysisToolCallRequest }
  ): Promise<ToolExecutionResult> {
    const { context, model, toolRequest, toolResults } = request;

    if (!context.projectPath) {
      return {
        success: false,
        error: 'Project path is required for file_deep_analysis',
        updatedToolResults: { ...toolResults },
      };
    }

    try {
      const { summary, results } = await this.executeFileAnalysisRequest(
        context.projectPath,
        model,
        toolRequest,
        toolResults
      );

      return {
        success: true,
        summaryMessage: summary,
        analysisResults: results,
        updatedToolResults: { ...toolResults },
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.emitAgentLog('Tool execution failed', 'error', {
        tool: toolRequest.tool,
        error: errorMessage,
      });

      return {
        success: false,
        error: errorMessage,
        updatedToolResults: { ...toolResults },
      };
    }
  }

  /**
   * Executes the file_deep_analysis tool by analyzing multiple files.
   * This method handles the entire lifecycle of a file analysis run:
   * - Creates run metadata
   * - Iterates through files
   * - Emits progress updates
   * - Collects results
   *
   * @param projectPath - Absolute path to project root
   * @param model - AI model to use for analysis
   * @param toolRequest - The file analysis request
   * @param toolResults - Mutable map to store results
   * @returns Summary and notes describing the results
   */
  private async executeFileAnalysisRequest(
    projectPath: string,
    model: string,
    toolRequest: FileDeepAnalysisToolCallRequest,
    toolResults: ToolResultMap
  ): Promise<{ summary: string; results: ToolResultMap }> {
    const runId = this.generateRunId();
    const runResults: ToolResultMap = {};
    const processed = new Set<string>();
    const startedAt = new Date().toISOString();

    this.emitAgentLog('File deep analysis started', 'info', {
      runId,
      task: toolRequest.task,
      files: toolRequest.files,
    });

    this.emitRunUpdate({
      runId,
      task: toolRequest.task,
      files: toolRequest.files,
      status: 'created',
      results: {},
      startedAt,
      updatedAt: startedAt,
    });

    // Process each file in the request
    for (const entry of toolRequest.files) {
      const relativePath = entry?.trim();
      if (!relativePath || processed.has(relativePath)) {
        continue;
      }
      processed.add(relativePath);

      this.emitRunUpdate({
        runId,
        task: toolRequest.task,
        files: toolRequest.files,
        status: 'in_progress',
        results: { ...runResults },
        currentFile: relativePath,
        startedAt,
        updatedAt: new Date().toISOString(),
      });

      this.emitStatus({
        filePath: relativePath,
        status: 'analyzing',
      });

      const absolutePath = path.join(projectPath, relativePath);

      try {
        const result = await this.analyzeFileContentUseCase.execute({
          absolutePath,
          relativePath,
          task: toolRequest.task,
          model,
        });
        toolResults[relativePath] = result;
        runResults[relativePath] = result;

        this.emitStatus({
          filePath: relativePath,
          status: 'completed',
          result,
        });
      } catch (error) {
        console.error(`File analysis failed for ${relativePath}:`, error);
        const fallback = {
          decision: 'exclude' as const,
          reason:
            error instanceof Error
              ? error.message
              : typeof error === 'string'
                ? error
                : 'Unknown analysis error',
        };
        toolResults[relativePath] = fallback;
        runResults[relativePath] = fallback;

        this.emitStatus({
          filePath: relativePath,
          status: 'completed',
          result: fallback,
        });

        this.emitAgentLog('File analysis failed', 'error', {
          file: relativePath,
          error: error instanceof Error ? error.message : String(error),
        });
      }

      this.emitRunUpdate({
        runId,
        task: toolRequest.task,
        files: toolRequest.files,
        status: 'in_progress',
        results: { ...runResults },
        currentFile: relativePath,
        startedAt,
        updatedAt: new Date().toISOString(),
      });
    }

    this.emitRunUpdate({
      runId,
      task: toolRequest.task,
      files: toolRequest.files,
      status: 'completed',
      results: { ...runResults },
      startedAt,
      updatedAt: new Date().toISOString(),
    });

    this.emitAgentLog('File deep analysis completed', 'info', {
      runId,
      task: toolRequest.task,
      results: runResults,
    });

    // Build summary message
    const includeCount = Object.values(runResults).filter((r) => r.decision === 'include').length;
    const excludeCount = Object.values(runResults).filter((r) => r.decision === 'exclude').length;
    const lines: string[] = [
      `[Tool Result] file_deep_analysis`,
      `Task: ${toolRequest.task}`,
      `Summary: include ${includeCount}, exclude ${excludeCount}`,
    ];

    if (Object.keys(runResults).length > 0) {
      lines.push('Details:');
    }

    Object.keys(runResults)
      .sort()
      .forEach((file) => {
        const result = runResults[file];
        const reason = result.reason || 'No reason provided';
        lines.push(`- ${file}: ${result.decision} — ${reason}`);
      });

    return {
      summary: lines.join('\n'),
      results: runResults,
    };
  }

  /**
   * Emits file analysis status update to the renderer.
   */
  private emitStatus(status: FileAnalysisStatus): void {
    if (this.windowManager.isMainWindowAvailable()) {
      this.windowManager.sendToRenderer(IPC_CHANNELS.FILE_ANALYSIS.STATUS_UPDATE, status);
    }
  }

  /**
   * Emits file analysis run update to the renderer.
   */
  private emitRunUpdate(event: FileAnalysisRunEvent): void {
    if (this.windowManager.isMainWindowAvailable()) {
      this.windowManager.sendToRenderer(IPC_CHANNELS.FILE_ANALYSIS.RUN_UPDATE, {
        ...event,
        updatedAt: event.updatedAt ?? new Date().toISOString(),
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
   * Generates a unique run ID for tracking.
   */
  private generateRunId(): string {
    return `run-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}
