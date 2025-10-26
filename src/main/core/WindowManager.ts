import { BrowserWindow, app } from 'electron';
import * as path from 'path';
import { APP_CONFIG } from '../../shared/constants';

/**
 * WindowManager - Single Responsibility: Window lifecycle management
 * Manages Electron browser windows
 */
export class WindowManager {
  private mainWindow: BrowserWindow | null = null;
  private readonly isDev: boolean;

  constructor() {
    this.isDev = !app.isPackaged;
  }

  /**
   * Create main application window
   */
  createMainWindow(): BrowserWindow {
    // Determine preload path based on environment
    // In dev: dist/main/main/core/ -> ../../preload/index.js
    const preloadPath = this.isDev
      ? path.join(__dirname, '../../preload/index.js')
      : path.join(__dirname, '../../preload/index.js');

    console.log('=== Window Manager Debug ===');
    console.log('isDev:', this.isDev);
    console.log('__dirname:', __dirname);
    console.log('preloadPath:', preloadPath);
    console.log('preload exists:', require('fs').existsSync(preloadPath));

    this.mainWindow = new BrowserWindow({
      width: APP_CONFIG.WINDOW.DEFAULT_WIDTH,
      height: APP_CONFIG.WINDOW.DEFAULT_HEIGHT,
      minWidth: APP_CONFIG.WINDOW.MIN_WIDTH,
      minHeight: APP_CONFIG.WINDOW.MIN_HEIGHT,
      title: APP_CONFIG.NAME,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: preloadPath,
      },
      show: false, // Show when ready to avoid flicker
    });

    // Load app
    if (this.isDev) {
      this.mainWindow.loadURL('http://localhost:5173');
      this.mainWindow.webContents.openDevTools();
    } else {
      this.mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
    }

    // Show window when ready
    this.mainWindow.once('ready-to-show', () => {
      this.mainWindow?.show();
    });

    // Handle window close
    this.mainWindow.on('closed', () => {
      this.mainWindow = null;
    });

    return this.mainWindow;
  }

  /**
   * Get main window instance
   */
  getMainWindow(): BrowserWindow | null {
    return this.mainWindow;
  }

  /**
   * Minimize main window
   */
  minimize(): void {
    this.mainWindow?.minimize();
  }

  /**
   * Maximize or restore main window
   */
  toggleMaximize(): void {
    if (this.mainWindow?.isMaximized()) {
      this.mainWindow.restore();
    } else {
      this.mainWindow?.maximize();
    }
  }

  /**
   * Close main window
   */
  close(): void {
    this.mainWindow?.close();
  }

  /**
   * Get window state
   */
  getState(): { isMaximized: boolean; isMinimized: boolean; isFullScreen: boolean } {
    return {
      isMaximized: this.mainWindow?.isMaximized() ?? false,
      isMinimized: this.mainWindow?.isMinimized() ?? false,
      isFullScreen: this.mainWindow?.isFullScreen() ?? false,
    };
  }

  /**
   * Send message to renderer
   */
  sendToRenderer(channel: string, ...args: any[]): void {
    this.mainWindow?.webContents.send(channel, ...args);
  }

  /**
   * Check if main window exists and is not destroyed
   */
  isMainWindowAvailable(): boolean {
    return this.mainWindow !== null && !this.mainWindow.isDestroyed();
  }
}
