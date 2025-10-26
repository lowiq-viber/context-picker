import { register } from 'tsconfig-paths';
import * as path from 'path';

// Register path aliases BEFORE any other imports
const distBaseUrl = path.join(__dirname);
register({
  baseUrl: distBaseUrl,
  paths: {
    '@/*': ['llm-providers/*'],
    '@llm-providers/*': ['llm-providers/*'],
    '@shared/*': ['llm-providers/shared/*'],
    '@utils/*': ['llm-providers/utils/*'],
    '@core/*': ['llm-providers/core/*'],
    '@integrations/*': ['llm-providers/integrations/*'],
    '@hosts/*': ['llm-providers/hosts/*'],
    '@services/*': ['llm-providers/services/*'],
    '@config': ['llm-providers/config.js'],
    '@registry': ['llm-providers/registry.js'],
  },
});

import { app, BrowserWindow } from 'electron';
import Store from 'electron-store';
import * as dotenv from 'dotenv';
import {
  FileSystemService,
  StorageService,
  AIService,
  WindowManager,
  FileWatcherService,
  TemplateService,
  SessionService,
  ProjectStateService,
} from './core';
import {
  SyncFileMetadataUseCase,
  ProcessChatUseCase,
  AnalyzeFileContentUseCase,
  SaveSessionUseCase,
  LoadSessionUseCase,
  DeleteSessionUseCase,
  GetSessionsUseCase,
  UpdateSessionUseCase,
} from './use-cases';
import { PlannerService } from './agents/PlannerService';
import { ToolExecutorService } from './agents/ToolExecutorService';
import { AgentOrchestrator } from './agents/AgentOrchestrator';
import { IpcHandler } from './infrastructure/IpcHandler';
import { ApiService } from './llm-providers/core/api/ApiService';
import { ElectronStateManager } from './llm-providers/core/storage/ElectronStateManager';
import { createElectronStorageContext } from './llm-providers/core/storage/ElectronStorageAdapter';

// Load environment variables from .env or .env.local
dotenv.config({ path: path.join(__dirname, '../../.env.local') });
dotenv.config({ path: path.join(__dirname, '../../.env') });

/**
 * Main process entry point
 * Follows Dependency Injection pattern - all dependencies are created and injected
 */
class Application {
  private windowManager: WindowManager;
  private fileSystemService: FileSystemService;
  private storageService: StorageService;
  private fileWatcherService: FileWatcherService;
  private templateService: TemplateService;
  private sessionService: SessionService;
  private projectStateService!: ProjectStateService;
  private saveSessionUseCase: SaveSessionUseCase;
  private loadSessionUseCase: LoadSessionUseCase;
  private deleteSessionUseCase: DeleteSessionUseCase;
  private getSessionsUseCase: GetSessionsUseCase;
  private updateSessionUseCase: UpdateSessionUseCase;
  private apiService!: ApiService;
  private aiService!: AIService;
  private syncFileMetadataUseCase!: SyncFileMetadataUseCase;
  private analyzeFileContentUseCase!: AnalyzeFileContentUseCase;
  private plannerService!: PlannerService;
  private toolExecutorService!: ToolExecutorService;
  private agentOrchestrator!: AgentOrchestrator;
  private processChatUseCase!: ProcessChatUseCase;
  private ipcHandler!: IpcHandler;

  constructor() {
    // Initialize core services
    this.windowManager = new WindowManager();
    this.fileSystemService = new FileSystemService();
    this.storageService = new StorageService();
    this.fileWatcherService = new FileWatcherService();
    this.templateService = new TemplateService(this.storageService);
    this.sessionService = new SessionService(this.storageService);

    // Initialize session use cases
    this.saveSessionUseCase = new SaveSessionUseCase(this.sessionService);
    this.loadSessionUseCase = new LoadSessionUseCase(this.sessionService);
    this.deleteSessionUseCase = new DeleteSessionUseCase(this.sessionService);
    this.getSessionsUseCase = new GetSessionsUseCase(this.sessionService);
    this.updateSessionUseCase = new UpdateSessionUseCase(this.sessionService);
  }

  /**
   * Initialize the application
   */
  async initialize(): Promise<void> {
    await app.whenReady();

    console.log('[INIT] Initializing LLM Provider System...');
    const globalStore = this.storageService.getStore();
    const secretsStore = new Store({
      name: 'llm-secrets',
      encryptionKey:
        process.env.LLM_SECRETS_ENCRYPTION_KEY || 'your-production-encryption-key',
    });
    const storageContext = createElectronStorageContext(globalStore, globalStore, secretsStore);
    const stateManager = await ElectronStateManager.initialize(storageContext);
    this.apiService = new ApiService(stateManager);
    console.log('[INIT] LLM Provider System Initialized.');

    // Bridge existing env configuration into the new provider system if available.
    const envApiKey = process.env.GEMINI_API_KEY;
    if (envApiKey) {
      this.apiService.setSetting('apiKey', envApiKey);
      this.apiService.setSetting('geminiApiKey', envApiKey);
      const config = this.apiService.getApiConfiguration();
      if (!config.apiProvider) {
        this.apiService.setSetting('apiProvider', 'gemini');
      }
    }

    this.aiService = new AIService(this.apiService);
    this.syncFileMetadataUseCase = new SyncFileMetadataUseCase(
      this.aiService,
      this.fileSystemService
    );

    this.projectStateService = new ProjectStateService(
      this.fileSystemService,
      this.storageService,
      this.fileWatcherService,
      this.templateService,
      this.syncFileMetadataUseCase
    );
    await this.projectStateService.initialize();

    this.analyzeFileContentUseCase = new AnalyzeFileContentUseCase(
      this.aiService,
      this.fileSystemService
    );
    this.plannerService = new PlannerService(this.aiService);
    this.toolExecutorService = new ToolExecutorService(
      this.analyzeFileContentUseCase,
      this.windowManager
    );
    this.agentOrchestrator = new AgentOrchestrator(
      this.plannerService,
      this.toolExecutorService,
      this.windowManager
    );
    this.processChatUseCase = new ProcessChatUseCase(this.agentOrchestrator);

    this.ipcHandler = new IpcHandler(
      this.fileSystemService,
      this.storageService,
      this.apiService,
      this.aiService,
      this.windowManager,
      this.templateService,
      this.projectStateService,
      this.syncFileMetadataUseCase,
      this.processChatUseCase,
      this.saveSessionUseCase,
      this.loadSessionUseCase,
      this.deleteSessionUseCase,
      this.getSessionsUseCase,
      this.updateSessionUseCase
    );
    this.ipcHandler.registerHandlers();

    // Create main window after state initialization completes
    this.windowManager.createMainWindow();

    // Handle activate event (macOS)
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        this.windowManager.createMainWindow();
      }
    });

    // Handle window-all-closed event
    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });

    // Handle before-quit event
    app.on('before-quit', () => {
      this.cleanup();
    });
  }

  /**
   * Cleanup before app quit
   */
  private cleanup(): void {
    if (this.ipcHandler) {
      this.ipcHandler.unregisterHandlers();
    }
    if (this.projectStateService) {
      void this.projectStateService.stopWatching();
    }
  }
}

// Create and start the application
const application = new Application();
application.initialize().catch((error) => {
  console.error('Failed to initialize application:', error);
  app.quit();
});
