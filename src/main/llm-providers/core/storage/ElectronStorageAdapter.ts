import Store from 'electron-store'
import { IStorage, ISecretsStorage, IStorageContext } from './IStorage'

/**
 * Electron-based storage implementation using electron-store
 */
export class ElectronStorage implements IStorage {
	private store: Store

	constructor(store: Store) {
		this.store = store
	}

	get<T>(key: string): T | undefined {
		return this.store.get(key) as T | undefined
	}

	async update(key: string, value: any): Promise<void> {
		if (value === undefined) {
			await this.delete(key)
			return
		}

		this.store.set(key, value)
	}

	async delete(key: string): Promise<void> {
		this.store.delete(key)
	}
}

/**
 * Electron-based secrets storage
 * Uses electron-store with encryption for sensitive data
 */
export class ElectronSecretsStorage implements ISecretsStorage {
	private secretsStore: Store

	constructor(store: Store) {
		this.secretsStore = store
	}

	async store(key: string, value: string): Promise<void> {
		this.secretsStore.set(`secrets.${key}`, value)
	}

	async get(key: string): Promise<string | undefined> {
		return this.secretsStore.get(`secrets.${key}`) as string | undefined
	}

	async delete(key: string): Promise<void> {
		this.secretsStore.delete(`secrets.${key}`)
	}
}

/**
 * Factory function to create Electron storage context
 * @param globalStore - electron-store instance for global state
 * @param workspaceStore - electron-store instance for workspace state (optional, defaults to globalStore)
 * @param secretsStore - electron-store instance for secrets (optional, defaults to globalStore with encryption)
 */
export function createElectronStorageContext(
	globalStore: Store,
	workspaceStore?: Store,
	secretsStore?: Store
): IStorageContext {
	return {
		globalState: new ElectronStorage(globalStore),
		workspaceState: new ElectronStorage(workspaceStore || globalStore),
		secrets: new ElectronSecretsStorage(secretsStore || globalStore),
	}
}
