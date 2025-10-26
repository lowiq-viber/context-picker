import Store from 'electron-store';
import type { AppState, PersistedProjectState } from '../../shared/types';

/**
 * StorageService - Single Responsibility: Data persistence
 * Wraps electron-store for type-safe, persistent storage
 * Following Dependency Inversion: depends on abstraction (Store interface)
 */
export class StorageService {
  private store: Store<Partial<AppState>>;

  constructor() {
    this.store = new Store<Partial<AppState>>({
      name: 'app-state',
      defaults: {
        fileTree: [],
        templates: [],
        fileStates: {},
        selectedFiles: [],
        chatMessages: [],
        fileFilters: {},
        savedSession: null,
        sessions: [],
      },
    });
  }

  /**
   * Get value by key
   */
  get<K extends keyof AppState>(key: K): AppState[K] | undefined {
    return this.store.get(key as any) as AppState[K] | undefined;
  }

  /**
   * Set value by key
   */
  set<K extends keyof AppState>(key: K, value: AppState[K]): void {
    this.store.set(key as any, value);
  }

  /**
   * Delete value by key
   */
  delete<K extends keyof AppState>(key: K): void {
    this.store.delete(key as any);
  }

  /**
   * Clear all stored data
   */
  clear(): void {
    this.store.clear();
  }

  /**
   * Check if key exists
   */
  has<K extends keyof AppState>(key: K): boolean {
    return this.store.has(key as any);
  }

  /**
   * Get all stored data
   */
  getAll(): Partial<AppState> {
    return this.store.store;
  }

  /**
   * Set multiple values at once
   */
  setAll(data: Partial<AppState>): void {
    for (const [key, value] of Object.entries(data)) {
      this.store.set(key, value);
    }
  }

  /**
   * Get the file path of the store
   */
  getPath(): string {
    return this.store.path;
  }

  /**
   * Expose underlying store for integration layers
   */
  getStore(): Store<Partial<AppState>> {
    return this.store;
  }

  /**
   * Retrieve persisted canonical project state snapshot.
   */
  getCanonicalProjectState(): PersistedProjectState | undefined {
    return this.store.get('canonicalProjectState' as any) as PersistedProjectState | undefined;
  }

  /**
   * Persist canonical project state snapshot.
   */
  setCanonicalProjectState(state: PersistedProjectState): void {
    this.store.set('canonicalProjectState' as any, state);
  }
}
