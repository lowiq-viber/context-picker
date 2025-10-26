/**
 * Generic storage interface for state persistence
 * Abstracts away platform-specific storage implementations (VSCode, Electron, etc.)
 */
export interface IStorage {
	/**
	 * Get a value from storage
	 * @param key - The key to retrieve
	 * @returns The stored value or undefined if not found
	 */
	get<T>(key: string): T | undefined

	/**
	 * Update a value in storage
	 * @param key - The key to update
	 * @param value - The value to store
	 * @returns Promise that resolves when the update is complete
	 */
	update(key: string, value: any): Promise<void>

	/**
	 * Delete a value from storage
	 * @param key - The key to delete
	 * @returns Promise that resolves when the delete is complete
	 */
	delete(key: string): Promise<void>
}

/**
 * Generic secrets storage interface for sensitive data
 * Abstracts away platform-specific secure storage implementations
 */
export interface ISecretsStorage {
	/**
	 * Store a secret value
	 * @param key - The key to store under
	 * @param value - The secret value to store
	 * @returns Promise that resolves when the secret is stored
	 */
	store(key: string, value: string): Promise<void>

	/**
	 * Retrieve a secret value
	 * @param key - The key to retrieve
	 * @returns Promise that resolves with the secret value or undefined
	 */
	get(key: string): Promise<string | undefined>

	/**
	 * Delete a secret value
	 * @param key - The key to delete
	 * @returns Promise that resolves when the secret is deleted
	 */
	delete(key: string): Promise<void>
}

/**
 * Combined storage context interface
 * Provides all storage mechanisms needed by StateManager
 */
export interface IStorageContext {
	/** Global state storage */
	globalState: IStorage

	/** Workspace-specific state storage */
	workspaceState: IStorage

	/** Secure secrets storage */
	secrets: ISecretsStorage
}
