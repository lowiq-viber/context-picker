/**
 * StorageService - Renderer-side wrapper for electron storage
 * Following Single Responsibility: Storage abstraction
 */
export class StorageService {
  async get<T>(key: string): Promise<T | undefined> {
    return await window.electronAPI.storage.get<T>(key);
  }

  async set<T>(key: string, value: T): Promise<void> {
    await window.electronAPI.storage.set(key, value);
  }

  async delete(key: string): Promise<void> {
    await window.electronAPI.storage.delete(key);
  }

  async clear(): Promise<void> {
    await window.electronAPI.storage.clear();
  }
}

export const storageService = new StorageService();
