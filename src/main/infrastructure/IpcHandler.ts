// Update: Wires storage into file watcher for baseline persistence.
import { ipcMain } from 'electron';
import type { ApiConfiguration, ModelInfo } from '@shared/api';
import type {
  FileSystemService,
  StorageService,
  AIService,
  WindowManager,
  TemplateService,
  ProjectStateService,
} from '../core';
import type {
  SyncFileMetadataUseCase,
  ProcessChatUseCase,
  SaveSessionUseCase,
  LoadSessionUseCase,
  DeleteSessionUseCase,
  GetSessionsUseCase,
  UpdateSessionUseCase,
} from '../use-cases';
import { IPC_CHANNELS } from '../../shared/ipc-channels';
import type { SyncFileMetadataRequest, LLMProviderInfo } from '../../shared/types';
import { ApiService } from '../llm-providers/core/api/ApiService';
import { providerRegistry } from '../llm-providers/providers/registry';
import type { ProviderModule } from '../llm-providers/providers/types';

/**
 * IpcHandler - Handles IPC communication between main and renderer
 * Following Dependency Inversion: Depends on abstractions (services)
 * Following Open-Closed: Can be extended with new handlers without modification
 */
export class IpcHandler {
  constructor(
    private fileSystemService: FileSystemService,
    private storageService: StorageService,
    private apiService: ApiService,
    private aiService: AIService,
    private windowManager: WindowManager,
    private templateService: TemplateService,
    private projectStateService: ProjectStateService,
    private syncFileMetadataUseCase: SyncFileMetadataUseCase,
    private processChatUseCase: ProcessChatUseCase,
    private saveSessionUseCase: SaveSessionUseCase,
    private loadSessionUseCase: LoadSessionUseCase,
    private deleteSessionUseCase: DeleteSessionUseCase,
    private getSessionsUseCase: GetSessionsUseCase,
    private updateSessionUseCase: UpdateSessionUseCase
  ) {
    this.projectStateService.subscribe((payload) => {
      this.windowManager.sendToRenderer(IPC_CHANNELS.STATE.UPDATED, payload);
    });
  }

  /**
   * Register all IPC handlers
   */
  registerHandlers(): void {
    this.registerFileSystemHandlers();
    this.registerProjectStateHandlers();
    this.registerStorageHandlers();
    this.registerAIHandlers();
    this.registerLlmHandlers();
    this.registerTemplateHandlers();
    this.registerWindowHandlers();
    this.registerSessionHandlers();
  }

  /**
   * Register file system handlers
   */
  private registerFileSystemHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.FILE_SYSTEM.LOAD_PROJECT, async () => {
      try {
        return await this.fileSystemService.loadProject();
      } catch (error: any) {
        console.error('Load project error:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.FILE_SYSTEM.READ_FILE, async (_, filePath: string) => {
      try {
        const content = await this.fileSystemService.readFile(filePath);
        if (content === null) {
          console.info(`[FileSystem] File not found: ${filePath}`);
        }
        return content;
      } catch (error: any) {
        console.error('Read file error:', error);
        throw error;
      }
    });

    ipcMain.handle(
      IPC_CHANNELS.FILE_SYSTEM.WRITE_FILE,
      async (_, filePath: string, content: string) => {
        try {
          await this.fileSystemService.writeFile(filePath, content);
          return true;
        } catch (error: any) {
          console.error('Write file error:', error);
          throw error;
        }
      }
    );

    ipcMain.handle(IPC_CHANNELS.FILE_SYSTEM.GET_FILE_TREE, async (_, dirPath: string) => {
      try {
        return await this.fileSystemService.buildFileTree(dirPath);
      } catch (error: any) {
        console.error('Get file tree error:', error);
        throw error;
      }
    });
  }

  private buildProviderInfo(provider: ProviderModule, config: ApiConfiguration): LLMProviderInfo {
    const fields = provider.createUIFields(config as any).map((field) => ({
      ...field,
      configKey: String(field.configKey),
    }));
    return {
      id: provider.id,
      name: provider.name,
      fields,
    };
  }

  private async refreshProviderModels(providerId: string): Promise<string[]> {
    switch (providerId) {
      case 'ollama':
        return this.fetchOllamaModels();
      default:
        return [];
    }
  }

  private async fetchOllamaModels(): Promise<string[]> {
    const config = this.apiService.getApiConfiguration();
    const baseUrl = this.normalizeBaseUrl(config.ollamaBaseUrl);

    try {
      const response = await fetch(new URL('/api/tags', baseUrl).toString(), { method: 'GET' });
      if (!response.ok) {
        throw new Error(`Ollama responded with status ${response.status}`);
      }

      const payload: any = await response.json();
      const models = Array.isArray(payload.models) ? payload.models : [];
      return models
        .map((model: any) => model?.name)
        .filter((name: any): name is string => typeof name === 'string' && name.length > 0);
    } catch (error: any) {
      console.error('Failed to refresh Ollama models:', error);
      throw error;
    }
  }

  private normalizeBaseUrl(baseUrl?: string): string {
    if (!baseUrl || baseUrl.trim().length === 0) {
      return 'http://localhost:11434';
    }
    if (!/^https?:\/\//i.test(baseUrl)) {
      return `http://${baseUrl}`;
    }
    return baseUrl;
  }

  /**
   * Register LLM configuration handlers
   */
  private registerLlmHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.LLM.GET_CONFIG, async () => {
      try {
        return this.apiService.getApiConfiguration();
      } catch (error: any) {
        console.error('Get LLM config error:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.LLM.SET_CONFIG, async (_, nextConfig: ApiConfiguration) => {
      try {
        this.apiService.setApiConfiguration(nextConfig);
        return this.apiService.getApiConfiguration();
      } catch (error: any) {
        console.error('Set LLM config error:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.LLM.UPDATE_CONFIG, async (_, key: string, value: any) => {
      try {
        this.apiService.setSetting(key, value);
        return this.apiService.getApiConfiguration();
      } catch (error: any) {
        console.error('Update LLM config error:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.LLM.GET_PROVIDERS, async (): Promise<LLMProviderInfo[]> => {
      try {
        const config = this.apiService.getApiConfiguration();
        return Array.from(providerRegistry.values()).map((provider) =>
          this.buildProviderInfo(provider, config)
        );
      } catch (error: any) {
        console.error('Get LLM providers error:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.LLM.REFRESH_MODELS, async (_, providerId: string) => {
      try {
        return await this.refreshProviderModels(providerId);
      } catch (error: any) {
        console.error('Refresh LLM models error:', error);
        throw error;
      }
    });

    ipcMain.handle(
      IPC_CHANNELS.LLM.GET_MODEL_INFO,
      async (_event, providerId: string, modelId: string): Promise<ModelInfo | undefined> => {
        try {
          return this.apiService.getProviderModelInfo(providerId, modelId);
        } catch (error: any) {
          console.error('Get LLM model info error:', error);
          throw error;
        }
      }
    );
  }

  /**
   * Register project state actions (Renderer -> Main) and state broadcasts.
   */
  private registerProjectStateHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.ACTION.RENDERER_READY, async () => {
      const payload = this.projectStateService.requestState('initial');
      this.windowManager.sendToRenderer(IPC_CHANNELS.STATE.INITIAL, payload);
      return true;
    });

    ipcMain.handle(IPC_CHANNELS.ACTION.LOAD_PROJECT, async () => {
      return await this.projectStateService.loadProjectViaDialog();
    });

    ipcMain.handle(
      IPC_CHANNELS.ACTION.START_WATCHING,
      async (_event, projectPath?: string) => {
        return await this.projectStateService.startWatching(projectPath);
      }
    );

    ipcMain.handle(IPC_CHANNELS.ACTION.STOP_WATCHING, async () => {
      return await this.projectStateService.stopWatching();
    });

    ipcMain.handle(
      IPC_CHANNELS.ACTION.SYNC_FILE,
      async (_event, payload: { filePath: string; model: string }) => {
        if (!payload || typeof payload.filePath !== 'string') {
          return { success: false, error: 'Invalid sync-file payload' };
        }
        return await this.projectStateService.syncFile(payload.filePath, payload.model);
      }
    );

    ipcMain.handle(
      IPC_CHANNELS.ACTION.UPDATE_FILE_TEMPLATE,
      async (_event, filePath: string, templateName: string) => {
        return await this.projectStateService.updateFileTemplate(filePath, templateName);
      }
    );

    ipcMain.handle(
      IPC_CHANNELS.ACTION.SET_SELECTED_FILES,
      async (_event, filePaths: string[]) => {
        await this.projectStateService.setSelectedFiles(Array.isArray(filePaths) ? filePaths : []);
        return true;
      }
    );

    ipcMain.handle(
      IPC_CHANNELS.ACTION.SET_FILE_FILTERS,
      async (_event, fileFilters: Record<string, Partial<import('../../shared/types').FileFilters>>) => {
        await this.projectStateService.setFileFilters(fileFilters);
        return true;
      }
    );

    ipcMain.handle(IPC_CHANNELS.ACTION.REQUEST_STATE, async () => {
      return this.projectStateService.requestState('manual');
    });
  }

  /**
   * Register storage handlers
   */
  private registerStorageHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.STORAGE.GET, (_, key: string) => {
      try {
        return this.storageService.get(key as any);
      } catch (error: any) {
        console.error('Storage get error:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.STORAGE.SET, (_, key: string, value: any) => {
      try {
        this.storageService.set(key as any, value);
        return true;
      } catch (error: any) {
        console.error('Storage set error:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.STORAGE.DELETE, (_, key: string) => {
      try {
        this.storageService.delete(key as any);
        return true;
      } catch (error: any) {
        console.error('Storage delete error:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.STORAGE.CLEAR, () => {
      try {
        this.storageService.clear();
        return true;
      } catch (error: any) {
        console.error('Storage clear error:', error);
        throw error;
      }
    });
  }

  /**
   * Register AI handlers
   */
  private registerAIHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.AI.GENERATE_CONTENT, async (_, options: any) => {
      try {
        return await this.aiService.generateWithRetry(options);
      } catch (error: any) {
        console.error('Generate content error:', error);
        throw error;
      }
    });

    ipcMain.handle(
      IPC_CHANNELS.AI.SYNC_FILE_METADATA,
      async (_, request: SyncFileMetadataRequest, template: any, model: string) => {
        const abortController = new AbortController();
        const filePath = request.relativePath || request.absolutePath;

        try {
          // Register the controller so it can be cancelled
          this.aiService.registerSyncController(filePath, abortController);

          const result = await this.syncFileMetadataUseCase.execute(
            request,
            template,
            model,
            abortController.signal
          );

          return result;
        } catch (error: any) {
          console.error('Sync file metadata error:', error);
          throw error;
        } finally {
          // Clean up the controller
          this.aiService.cleanupSyncController(filePath);
        }
      }
    );

    ipcMain.handle(IPC_CHANNELS.AI.CANCEL_SYNC, async (_, filePath: string) => {
      try {
        return this.aiService.cancelSync(filePath);
      } catch (error: any) {
        console.error('Cancel sync error:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.AI.PROCESS_CHAT, async (_, request: any) => {
      try {
        return await this.processChatUseCase.execute(request);
      } catch (error: any) {
        console.error('Process chat error:', error);
        throw error;
      }
    });
  }

  /**
   * Register template handlers
   */
  private registerTemplateHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.TEMPLATES.GET_ALL, async () => {
      try {
        return await this.templateService.getAll();
      } catch (error: any) {
        console.error('Get templates error:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.TEMPLATES.CREATE, async (_, template: any) => {
      try {
        return await this.templateService.create(template);
      } catch (error: any) {
        console.error('Create template error:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.TEMPLATES.UPDATE, async (_, id: number, updates: any) => {
      try {
        return await this.templateService.update(id, updates);
      } catch (error: any) {
        console.error('Update template error:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.TEMPLATES.DELETE, async (_, id: number) => {
      try {
        return await this.templateService.delete(id);
      } catch (error: any) {
        console.error('Delete template error:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.TEMPLATES.APPLY_TO_ALL, async (_, templateName: string, filePaths: string[]) => {
      try {
        return await this.templateService.applyToAll(templateName, filePaths);
      } catch (error: any) {
        console.error('Apply template to all error:', error);
        throw error;
      }
    });

    ipcMain.handle(
      IPC_CHANNELS.TEMPLATES.APPLY_TO_FILE,
      async (_, filePath: string, templateName: string) => {
        try {
          return await this.templateService.applyToFile(filePath, templateName);
        } catch (error: any) {
          console.error('Apply template to file error:', error);
          throw error;
        }
      }
    );
  }

  /**
   * Register session handlers
   */
  private registerSessionHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.SESSION.LIST, async () => {
      try {
        return await this.getSessionsUseCase.execute();
      } catch (error: any) {
        console.error('세션 목록 조회 오류:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.SESSION.SAVE, async (_event, payload: any) => {
      try {
        return await this.saveSessionUseCase.execute(payload);
      } catch (error: any) {
        console.error('세션 저장 오류:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.SESSION.LOAD, async (_event, id: string) => {
      try {
        return await this.loadSessionUseCase.execute(id);
      } catch (error: any) {
        console.error('세션 불러오기 오류:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.SESSION.DELETE, async (_event, id: string) => {
      try {
        return await this.deleteSessionUseCase.execute(id);
      } catch (error: any) {
        console.error('세션 삭제 오류:', error);
        throw error;
      }
    });

    ipcMain.handle(IPC_CHANNELS.SESSION.UPDATE, async (_event, id: string, updates: any) => {
      try {
        return await this.updateSessionUseCase.execute(id, updates);
      } catch (error: any) {
        console.error('세션 업데이트 오류:', error);
        throw error;
      }
    });
  }

  /**
   * Register window handlers
   */
  private registerWindowHandlers(): void {
    ipcMain.handle(IPC_CHANNELS.WINDOW.MINIMIZE, () => {
      this.windowManager.minimize();
      return true;
    });

    ipcMain.handle(IPC_CHANNELS.WINDOW.MAXIMIZE, () => {
      this.windowManager.toggleMaximize();
      return true;
    });

    ipcMain.handle(IPC_CHANNELS.WINDOW.CLOSE, () => {
      this.windowManager.close();
      return true;
    });

    ipcMain.handle(IPC_CHANNELS.WINDOW.GET_STATE, () => {
      return this.windowManager.getState();
    });
  }

  /**
   * Unregister all handlers (cleanup)
   */
  unregisterHandlers(): void {
    Object.values(IPC_CHANNELS).forEach((channelGroup) => {
      Object.values(channelGroup).forEach((channel) => {
        ipcMain.removeHandler(channel);
      });
    });
  }
}
