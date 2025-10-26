/**
 * Check if Electron API is available
 */
export function isElectronAPIAvailable(): boolean {
  return typeof window !== 'undefined' && window.electronAPI !== undefined;
}

/**
 * Get Electron API or throw error
 */
export function getElectronAPI() {
  if (!isElectronAPIAvailable()) {
    throw new Error(
      'Electron API is not available. Make sure the preload script is loaded correctly.'
    );
  }
  return window.electronAPI;
}
