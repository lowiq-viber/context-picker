import * as path from 'path';
import type { AIService } from '../core/AIService';
import type { FileSystemService } from '../core/FileSystemService';
import type { Template, SyncFileMetadataRequest } from '../../shared/types';
import { APP_CONFIG } from '../../shared/constants';

/**
 * SyncFileMetadataUseCase - Orchestrates file metadata synchronization
 * Following Single Responsibility: Coordinates AI service to sync file metadata
 */
export class SyncFileMetadataUseCase {
  constructor(private aiService: AIService, private fileSystemService: FileSystemService) {}

  /**
   * Sync metadata for a single file
   */
  async execute(
    request: SyncFileMetadataRequest,
    template: Template,
    model: string,
    abortSignal?: AbortSignal
  ): Promise<string> {
    if (!this.aiService.isInitialized()) {
      throw new Error('AI service not initialized');
    }

    const { absolutePath, relativePath } = request;
    if (!absolutePath) {
      throw new Error('Absolute path is required to sync file metadata');
    }

    const fileContent = await this.fileSystemService.readFile(absolutePath);
    if (fileContent === null) {
      throw new Error(`File not found: ${absolutePath}`);
    }
    const fileName = path.basename(relativePath || absolutePath);

    const processedPrompt = this.processTemplate(template.prompt, {
      filePath: relativePath || absolutePath,
      fileName,
      fileContent,
    });

    const result = await this.aiService.generateWithRetry(
      {
        type: 'sync',
        model: model,
        prompt: processedPrompt,
      },
      APP_CONFIG.AI.MAX_RETRIES,
      abortSignal
    );

    if (!result.success) {
      throw new Error(result.error || 'Failed to generate metadata');
    }

    return result.text.trim();
  }

  /**
   * Process template variables
   */
  private processTemplate(
    prompt: string,
    context: { filePath: string; fileName: string; fileContent: string }
  ): string {
    return prompt
      .replace(/{filePath}/g, context.filePath)
      .replace(/{fileName}/g, context.fileName)
      .replace(/{fileContent}/g, context.fileContent);
  }
}
