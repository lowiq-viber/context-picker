import { ApiConfiguration } from "@shared/api"
import {
    GlobalState,
    GlobalStateAndSettings,
    GlobalStateAndSettingsKey,
    GlobalStateKey,
    LocalState,
    LocalStateKey,
    SecretKey,
    Secrets,
    Settings,
    SettingsKey,
} from "@shared/storage/state-keys"
import { IStorageContext } from "./IStorage"
import {
    readTaskSettingsFromStorage,
    writeTaskSettingsToStorage,
} from "./disk"
import { STATE_MANAGER_NOT_INITIALIZED } from "./error-messages"

export interface PersistenceErrorEvent {
    error: Error
}

/**
 * Production-ready StateManager for Electron environment
 * Features:
 * - In-memory caching for fast access
 * - Debounced disk persistence (500ms)
 * - Batch updates
 * - Async secrets handling
 * - Task-specific settings
 * - Error recovery
 */
export class ElectronStateManager {
    private static instance: ElectronStateManager | null = null
    private storageContext: IStorageContext
    private isInitialized = false

    // In-memory caches
    private globalStateCache: GlobalStateAndSettings = {} as GlobalStateAndSettings
    private taskStateCache: Partial<Settings> = {}
    private remoteConfigCache: Partial<GlobalStateAndSettings> = {} as GlobalStateAndSettings
    private secretsCache: Secrets = {} as Secrets
    private workspaceStateCache: LocalState = {} as LocalState

    // Debounced persistence state
    private pendingGlobalState = new Set<GlobalStateAndSettingsKey>()
    private pendingTaskState = new Map<string, Set<SettingsKey>>()
    private pendingSecrets = new Set<SecretKey>()
    private pendingWorkspaceState = new Set<LocalStateKey>()
    private persistenceTimeout: NodeJS.Timeout | null = null
    private readonly PERSISTENCE_DELAY_MS = 500

    // Callbacks
    onPersistenceError?: (event: PersistenceErrorEvent) => void
    onSyncExternalChange?: () => void | Promise<void>

    private constructor(storageContext: IStorageContext) {
        this.storageContext = storageContext
    }

    /**
     * Initialize the StateManager by loading data from storage
     */
    public static async initialize(storageContext: IStorageContext): Promise<ElectronStateManager> {
        if (!ElectronStateManager.instance) {
            ElectronStateManager.instance = new ElectronStateManager(storageContext)
        }

        if (ElectronStateManager.instance.isInitialized) {
            throw new Error("ElectronStateManager has already been initialized.")
        }

        try {
            await ElectronStateManager.instance.loadInitialState()
            ElectronStateManager.instance.isInitialized = true
        } catch (error) {
            console.error("[ElectronStateManager] Failed to initialize:", error)
            throw error
        }

        return ElectronStateManager.instance
    }

    public static get(): ElectronStateManager {
        if (!ElectronStateManager.instance) {
            throw new Error("ElectronStateManager has not been initialized")
        }
        return ElectronStateManager.instance
    }

    /**
     * Register callbacks for state manager events
     */
    public registerCallbacks(callbacks: {
        onPersistenceError?: (event: PersistenceErrorEvent) => void | Promise<void>
        onSyncExternalChange?: () => void | Promise<void>
    }): void {
        if (callbacks.onPersistenceError) {
            this.onPersistenceError = callbacks.onPersistenceError
        }
        if (callbacks.onSyncExternalChange) {
            this.onSyncExternalChange = callbacks.onSyncExternalChange
        }
    }

    /**
     * Load initial state from storage into cache
     */
    private async loadInitialState(): Promise<void> {
        // Load global state from storage
        const globalStateKeys: (keyof GlobalState)[] = [
            'lastShownAnnouncementId',
            'taskHistory',
            'userInfo',
            'favoritedModelIds',
            'mcpMarketplaceEnabled',
            'mcpResponsesCollapsed',
            'terminalReuseEnabled',
            'vscodeTerminalExecutionMode',
            'isNewUser',
            'welcomeViewCompleted',
            'mcpDisplayMode',
            'workspaceRoots',
            'primaryRootIndex',
            'multiRootEnabled',
            'hooksEnabled',
            'lastDismissedInfoBannerVersion',
            'lastDismissedModelBannerVersion',
            'lastDismissedCliBannerVersion',
        ]

        for (const key of globalStateKeys) {
            const value = this.storageContext.globalState.get(key)
            if (value !== undefined) {
                (this.globalStateCache as any)[key] = value
            }
        }

        // Load settings from storage
        const settingsKeys: (keyof Settings)[] = [
            'apiProvider',
            'apiModelId',
            'syncApiModel',
            'maxTokens',
            'thinkingBudgetTokens',
            'reasoningEffort',
            'chatMaxTokens',
            'chatThinkingBudgetTokens',
            'chatReasoningEffort',
            'syncMaxTokens',
            'syncThinkingBudgetTokens',
            'syncReasoningEffort',
            'awsRegion',
            'awsUseCrossRegionInference',
            'awsUseGlobalInference',
            'awsBedrockUsePromptCache',
            'awsBedrockEndpoint',
            'awsProfile',
            'awsUseProfile',
            'awsAuthentication',
            'vertexProjectId',
            'vertexRegion',
            'openAiBaseUrl',
            'openAiHeaders',
            'ollamaBaseUrl',
            'ollamaApiOptionsCtxNum',
            'lmStudioBaseUrl',
            'lmStudioMaxTokens',
            'anthropicBaseUrl',
            'geminiBaseUrl',
            'requestyBaseUrl',
            'azureApiVersion',
            'openRouterProviderSorting',
            'liteLlmBaseUrl',
            'liteLlmUsePromptCache',
            'qwenApiLine',
            'moonshotApiLine',
            'zaiApiLine',
            'asksageApiUrl',
            'fireworksModelMaxCompletionTokens',
            'fireworksModelMaxTokens',
            'openRouterModelInfo',
        ]

        for (const key of settingsKeys) {
            const value = this.storageContext.globalState.get(key)
            if (value !== undefined) {
                (this.globalStateCache as any)[key] = value
            }
        }

        // Load secrets from storage
        const secretKeys: SecretKey[] = [
            'apiKey',
            'openRouterApiKey',
            'contextpickerAccountId',
            'awsAccessKey',
            'awsSecretKey',
            'awsSessionToken',
            'awsBedrockApiKey',
            'openAiApiKey',
            'ollamaApiKey',
            'geminiApiKey',
            'openAiNativeApiKey',
            'deepSeekApiKey',
            'requestyApiKey',
            'togetherApiKey',
            'qwenApiKey',
            'doubaoApiKey',
            'mistralApiKey',
            'liteLlmApiKey',
            'fireworksApiKey',
            'asksageApiKey',
            'xaiApiKey',
            'sambanovaApiKey',
            'cerebrasApiKey',
            'groqApiKey',
            'moonshotApiKey',
            'nebiusApiKey',
            'basetenApiKey',
            'huggingFaceApiKey',
            'huaweiCloudMaasApiKey',
            'difyApiKey',
            'vercelAiGatewayApiKey',
            'zaiApiKey',
        ]

        for (const key of secretKeys) {
            const value = await this.storageContext.secrets.get(key)
            if (value !== undefined) {
                this.secretsCache[key] = value
            }
        }

        // Initialize workspace state cache (empty for now)
        this.workspaceStateCache = {} as LocalState
    }

    /**
     * Set method for global state keys - updates cache immediately and schedules debounced persistence
     */
    setGlobalState<K extends keyof GlobalStateAndSettings>(key: K, value: GlobalStateAndSettings[K]): void {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }

        if (value === undefined) {
            delete this.globalStateCache[key]
        } else {
            this.globalStateCache[key] = value
        }
        this.pendingGlobalState.add(key)
        this.scheduleDebouncedPersistence()
    }

    /**
     * Batch set method for global state keys
     */
    setGlobalStateBatch(updates: Partial<GlobalStateAndSettings>): void {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }

        const globalCache = this.globalStateCache as unknown as Record<string, GlobalStateAndSettings[keyof GlobalStateAndSettings]>
        Object.entries(updates).forEach(([key, value]) => {
            if (value === undefined) {
                delete globalCache[key]
            } else {
                globalCache[key] = value as GlobalStateAndSettings[keyof GlobalStateAndSettings]
            }
            this.pendingGlobalState.add(key as GlobalStateAndSettingsKey)
        })
        this.scheduleDebouncedPersistence()
    }

    /**
     * Set method for task settings keys
     */
    setTaskSettings<K extends keyof Settings>(taskId: string, key: K, value: Settings[K]): void {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }

        this.taskStateCache[key] = value
        if (!this.pendingTaskState.has(taskId)) {
            this.pendingTaskState.set(taskId, new Set())
        }
        this.pendingTaskState.get(taskId)!.add(key)
        this.scheduleDebouncedPersistence()
    }

    /**
     * Batch set method for task settings keys
     */
    setTaskSettingsBatch(taskId: string, updates: Partial<Settings>): void {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }

        Object.assign(this.taskStateCache, updates)
        if (!this.pendingTaskState.has(taskId)) {
            this.pendingTaskState.set(taskId, new Set())
        }
        Object.keys(updates).forEach((key) => {
            this.pendingTaskState.get(taskId)!.add(key as SettingsKey)
        })
        this.scheduleDebouncedPersistence()
    }

    /**
     * Load task settings from disk into cache
     */
    async loadTaskSettings(taskId: string): Promise<void> {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }

        try {
            const taskSettings = await readTaskSettingsFromStorage(taskId)
            Object.assign(this.taskStateCache, taskSettings)
        } catch (error) {
            console.error("[ElectronStateManager] Failed to load task settings:", error)
        }
    }

    /**
     * Clear task settings cache - ensures pending changes are persisted first
     */
    async clearTaskSettings(): Promise<void> {
        if (this.pendingTaskState.size > 0) {
            try {
                await this.persistTaskStateBatch(this.pendingTaskState)
                this.pendingTaskState.clear()
            } catch (error) {
                console.error("[ElectronStateManager] Failed to persist task settings before clearing:", error)
            }
        }

        this.taskStateCache = {}
        this.pendingTaskState.clear()
    }

    /**
     * Set method for secret keys - updates cache immediately and schedules debounced persistence
     */
    setSecret<K extends keyof Secrets>(key: K, value: Secrets[K]): void {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }

        if (value === undefined) {
            delete this.secretsCache[key]
        } else {
            this.secretsCache[key] = value
        }
        this.pendingSecrets.add(key)
        this.scheduleDebouncedPersistence()
    }

    /**
     * Batch set method for secret keys
     */
    setSecretsBatch(updates: Partial<Secrets>): void {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }

        const secretsCache = this.secretsCache as unknown as Record<string, Secrets[keyof Secrets]>
        Object.entries(updates).forEach(([key, value]) => {
            if (value === undefined) {
                delete secretsCache[key]
            } else {
                secretsCache[key] = value as Secrets[keyof Secrets]
            }
            this.pendingSecrets.add(key as SecretKey)
        })
        this.scheduleDebouncedPersistence()
    }

    /**
     * Set method for workspace state keys
     */
    setWorkspaceState<K extends keyof LocalState>(key: K, value: LocalState[K]): void {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }

        if (value === undefined) {
            delete this.workspaceStateCache[key]
        } else {
            this.workspaceStateCache[key] = value
        }
        this.pendingWorkspaceState.add(key)
        this.scheduleDebouncedPersistence()
    }

    /**
     * Batch set method for workspace state keys
     */
    setWorkspaceStateBatch(updates: Partial<LocalState>): void {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }

        const workspaceCache = this.workspaceStateCache as unknown as Record<string, LocalState[keyof LocalState]>
        Object.entries(updates).forEach(([key, value]) => {
            if (value === undefined) {
                delete workspaceCache[key]
            } else {
                workspaceCache[key] = value as LocalState[keyof LocalState]
            }
            this.pendingWorkspaceState.add(key as LocalStateKey)
        })
        this.scheduleDebouncedPersistence()
    }

    /**
     * Set method for remote config field - updates cache immediately (no persistence)
     */
    setRemoteConfigField<K extends keyof GlobalStateAndSettings>(key: K, value: GlobalStateAndSettings[K]): void {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }

        this.remoteConfigCache[key] = value
    }

    /**
     * Get remote config settings
     */
    getRemoteConfigSettings(): Partial<GlobalStateAndSettings> {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }

        return this.remoteConfigCache
    }

    /**
     * Clear remote config cache
     */
    clearRemoteConfig(): void {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }

        this.remoteConfigCache = {} as GlobalStateAndSettings
    }

    /**
     * Get method for global settings keys - reads from in-memory cache
     * Precedence: remote config > task settings > global settings
     */
    getGlobalSettingsKey<K extends keyof Settings>(key: K): Settings[K] | undefined {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }
        if (this.remoteConfigCache[key] !== undefined) {
            return this.remoteConfigCache[key] as Settings[K]
        }
        if (this.taskStateCache[key] !== undefined) {
            return this.taskStateCache[key] as Settings[K]
        }
        return this.globalStateCache[key]
    }

    /**
     * Get method for global state keys - reads from in-memory cache
     */
    getGlobalStateKey<K extends keyof GlobalState>(key: K): GlobalState[K] | undefined {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }
        if (this.remoteConfigCache[key] !== undefined) {
            return this.remoteConfigCache[key] as GlobalState[K]
        }
        return this.globalStateCache[key]
    }

    /**
     * Get method for secret keys - reads from in-memory cache
     */
    getSecretKey<K extends keyof Secrets>(key: K): Secrets[K] {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }
        return this.secretsCache[key]
    }

    /**
     * Get method for workspace state keys - reads from in-memory cache
     */
    getWorkspaceStateKey<K extends keyof LocalState>(key: K): LocalState[K] {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }
        return this.workspaceStateCache[key]
    }

    /**
     * Get API configuration
     */
    getApiConfiguration(): ApiConfiguration {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }

        return this.constructApiConfigurationFromCache()
    }

    /**
     * Set API configuration
     */
    setApiConfiguration(apiConfiguration: ApiConfiguration): void {
        if (!this.isInitialized) {
            throw new Error(STATE_MANAGER_NOT_INITIALIZED)
        }

        const {
            // Unified configuration keys (new API)
            apiProvider,
            apiModelId,
            syncApiModel,
            maxTokens,
            thinkingBudgetTokens,
            reasoningEffort,
            chatMaxTokens,
            chatThinkingBudgetTokens,
            chatReasoningEffort,
            syncMaxTokens,
            syncThinkingBudgetTokens,
            syncReasoningEffort,
            vsCodeLmModelSelector,
            awsBedrockCustomSelected,
            awsBedrockCustomModelBaseId,
            openRouterModelInfo,
            openAiModelInfo,
            liteLlmModelInfo,
            requestyModelInfo,
            groqModelInfo,
            basetenModelInfo,
            huggingFaceModelInfo,
            huaweiCloudMaasModelInfo,
            vercelAiGatewayModelInfo,
            ocaModelInfo,

            // Secrets and other config
            apiKey,
            openRouterApiKey,
            awsAccessKey,
            awsSecretKey,
            awsSessionToken,
            awsRegion,
            awsUseCrossRegionInference,
            awsUseGlobalInference,
            awsBedrockUsePromptCache,
            awsBedrockEndpoint,
            awsBedrockApiKey,
            awsProfile,
            awsUseProfile,
            awsAuthentication,
            vertexProjectId,
            vertexRegion,
            openAiBaseUrl,
            openAiApiKey,
            openAiHeaders,
            ollamaBaseUrl,
            ollamaApiKey,
            ollamaApiOptionsCtxNum,
            lmStudioBaseUrl,
            lmStudioMaxTokens,
            anthropicBaseUrl,
            geminiApiKey,
            geminiBaseUrl,
            openAiNativeApiKey,
            deepSeekApiKey,
            requestyApiKey,
            requestyBaseUrl,
            togetherApiKey,
            qwenApiKey,
            doubaoApiKey,
            mistralApiKey,
            azureApiVersion,
            openRouterProviderSorting,
            liteLlmBaseUrl,
            liteLlmApiKey,
            liteLlmUsePromptCache,
            qwenApiLine,
            moonshotApiLine,
            zaiApiLine,
            asksageApiKey,
            asksageApiUrl,
            xaiApiKey,
            contextpickerAccountId,
            sambanovaApiKey,
            cerebrasApiKey,
            groqApiKey,
            moonshotApiKey,
            nebiusApiKey,
            fireworksApiKey,
            fireworksModelMaxCompletionTokens,
            fireworksModelMaxTokens,
            sapAiResourceGroup,
            claudeCodePath,
            qwenCodeOauthPath,
            basetenApiKey,
            huggingFaceApiKey,
            huaweiCloudMaasApiKey,
            difyApiKey,
            difyBaseUrl,
            vercelAiGatewayApiKey,
            zaiApiKey,
            requestTimeoutMs,
            syncRequestDelayMs,
            ocaBaseUrl,
            ocaMode,
        } = apiConfiguration

        // Batch update global state keys
        this.setGlobalStateBatch({
            // Unified configuration keys (new API)
            apiProvider,
            apiModelId,
            syncApiModel,
            maxTokens,
            thinkingBudgetTokens,
            reasoningEffort,
            chatMaxTokens,
            chatThinkingBudgetTokens,
            chatReasoningEffort,
            syncMaxTokens,
            syncThinkingBudgetTokens,
            syncReasoningEffort,
            vsCodeLmModelSelector,
            awsBedrockCustomSelected,
            awsBedrockCustomModelBaseId,
            openRouterModelInfo,
            openAiModelInfo,
            liteLlmModelInfo,
            requestyModelInfo,
            groqModelInfo,
            basetenModelInfo,
            huggingFaceModelInfo,
            huaweiCloudMaasModelInfo,
            vercelAiGatewayModelInfo,
            ocaModelInfo,

            // Global state updates
            awsRegion,
            awsUseCrossRegionInference,
            awsUseGlobalInference,
            awsBedrockUsePromptCache,
            awsBedrockEndpoint,
            awsProfile,
            awsUseProfile,
            awsAuthentication,
            vertexProjectId,
            vertexRegion,
            requestyBaseUrl,
            openAiBaseUrl,
            openAiHeaders,
            ollamaBaseUrl,
            ollamaApiOptionsCtxNum,
            lmStudioBaseUrl,
            lmStudioMaxTokens,
            anthropicBaseUrl,
            geminiBaseUrl,
            azureApiVersion,
            openRouterProviderSorting,
            liteLlmBaseUrl,
            liteLlmUsePromptCache,
            qwenApiLine,
            moonshotApiLine,
            zaiApiLine,
            asksageApiUrl,
            requestTimeoutMs,
            syncRequestDelayMs,
            fireworksModelMaxCompletionTokens,
            fireworksModelMaxTokens,
            sapAiResourceGroup,
            claudeCodePath,
            difyBaseUrl,
            qwenCodeOauthPath,
            ocaBaseUrl,
            ocaMode,
        })

        // Batch update secrets
        this.setSecretsBatch({
            apiKey,
            openRouterApiKey,
            contextpickerAccountId,
            awsAccessKey,
            awsSecretKey,
            awsSessionToken,
            awsBedrockApiKey,
            openAiApiKey,
            ollamaApiKey,
            geminiApiKey,
            openAiNativeApiKey,
            deepSeekApiKey,
            requestyApiKey,
            togetherApiKey,
            qwenApiKey,
            doubaoApiKey,
            mistralApiKey,
            liteLlmApiKey,
            fireworksApiKey,
            asksageApiKey,
            xaiApiKey,
            sambanovaApiKey,
            cerebrasApiKey,
            groqApiKey,
            moonshotApiKey,
            nebiusApiKey,
            basetenApiKey,
            huggingFaceApiKey,
            huaweiCloudMaasApiKey,
            difyApiKey,
            vercelAiGatewayApiKey,
            zaiApiKey,
        })
    }

    /**
     * Reinitialize the state manager by clearing all state and reloading from storage
     */
    async reInitialize(currentTaskId?: string): Promise<void> {
        this.dispose()
        await ElectronStateManager.initialize(this.storageContext)

        if (currentTaskId) {
            await this.loadTaskSettings(currentTaskId)
        }
    }

    /**
     * Dispose of the state manager
     */
    private dispose(): void {
        if (this.persistenceTimeout) {
            clearTimeout(this.persistenceTimeout)
            this.persistenceTimeout = null
        }

        this.pendingGlobalState.clear()
        this.pendingSecrets.clear()
        this.pendingWorkspaceState.clear()
        this.pendingTaskState.clear()

        this.globalStateCache = {} as GlobalStateAndSettings
        this.secretsCache = {} as Secrets
        this.workspaceStateCache = {} as LocalState
        this.taskStateCache = {}
        this.remoteConfigCache = {} as GlobalStateAndSettings

        this.isInitialized = false
    }

    /**
     * Schedule debounced persistence - simple timeout-based persistence
     */
    private scheduleDebouncedPersistence(): void {
        if (this.persistenceTimeout) {
            clearTimeout(this.persistenceTimeout)
        }

        this.persistenceTimeout = setTimeout(async () => {
            try {
                await Promise.all([
                    this.persistGlobalStateBatch(this.pendingGlobalState),
                    this.persistSecretsBatch(this.pendingSecrets),
                    this.persistWorkspaceStateBatch(this.pendingWorkspaceState),
                    this.persistTaskStateBatch(this.pendingTaskState),
                ])

                this.pendingGlobalState.clear()
                this.pendingSecrets.clear()
                this.pendingWorkspaceState.clear()
                this.pendingTaskState.clear()
                this.persistenceTimeout = null
            } catch (error) {
                console.error("[ElectronStateManager] Failed to persist pending changes:", error)
                this.persistenceTimeout = null
                this.onPersistenceError?.({ error: error as Error })
            }
        }, this.PERSISTENCE_DELAY_MS)
    }

    /**
     * Private method to batch persist global state keys with Promise.all
     */
    private async persistGlobalStateBatch(keys: Set<GlobalStateAndSettingsKey>): Promise<void> {
        try {
            await Promise.all(
                Array.from(keys).map((key) => {
                    const value = this.globalStateCache[key]
                    if (value === undefined) {
                        return this.storageContext.globalState.delete(key)
                    }
                    return this.storageContext.globalState.update(key, value)
                }),
            )
        } catch (error) {
            console.error("[ElectronStateManager] Failed to persist global state batch:", error)
            throw error
        }
    }

    /**
     * Private method to batch persist task state keys with a single write operation
     */
    private async persistTaskStateBatch(pendingTaskStates: Map<string, Set<SettingsKey>>): Promise<void> {
        if (pendingTaskStates.size === 0) {
            return
        }
        try {
            await Promise.all(
                Array.from(pendingTaskStates.entries()).map(([taskId, keys]) => {
                    if (keys.size === 0) {
                        return Promise.resolve()
                    }
                    const settingsToWrite: Record<string, any> = {}
                    for (const key of keys) {
                        const value = this.taskStateCache[key]
                        if (value !== undefined) {
                            settingsToWrite[key] = value
                        }
                    }
                    return writeTaskSettingsToStorage(taskId, settingsToWrite)
                }),
            )
        } catch (error) {
            console.error("[ElectronStateManager] Failed to persist task settings batch:", error)
            throw error
        }
    }

    /**
     * Private method to batch persist secrets with Promise.all
     */
    private async persistSecretsBatch(keys: Set<SecretKey>): Promise<void> {
        try {
            await Promise.all(
                Array.from(keys).map((key) => {
                    const value = this.secretsCache[key]
                    if (value !== undefined) {
                        return this.storageContext.secrets.store(key, value)
                    }
                    return this.storageContext.secrets.delete(key)
                }),
            )
        } catch (error) {
            console.error("[ElectronStateManager] Failed to persist secrets batch:", error)
            throw error
        }
    }

    /**
     * Private method to batch persist workspace state keys with Promise.all
     */
    private async persistWorkspaceStateBatch(keys: Set<LocalStateKey>): Promise<void> {
        try {
            await Promise.all(
                Array.from(keys).map((key) => {
                    const value = this.workspaceStateCache[key]
                    if (value === undefined) {
                        return this.storageContext.workspaceState.delete(key)
                    }
                    return this.storageContext.workspaceState.update(key, value)
                }),
            )
        } catch (error) {
            console.error("[ElectronStateManager] Failed to persist workspace state batch:", error)
            throw error
        }
    }

    /**
     * Construct API configuration from cached component keys
     */
    private constructApiConfigurationFromCache(): ApiConfiguration {
        return {
            // Unified configuration keys (new API)
            apiProvider:
                this.remoteConfigCache["apiProvider"] ||
                this.taskStateCache["apiProvider"] ||
                this.globalStateCache["apiProvider"],
            apiModelId: this.taskStateCache["apiModelId"] || this.globalStateCache["apiModelId"],
            syncApiModel: this.taskStateCache["syncApiModel"] || this.globalStateCache["syncApiModel"],
            maxTokens: this.taskStateCache["maxTokens"] || this.globalStateCache["maxTokens"],
            thinkingBudgetTokens:
                this.taskStateCache["thinkingBudgetTokens"] || this.globalStateCache["thinkingBudgetTokens"],
            reasoningEffort: this.taskStateCache["reasoningEffort"] || this.globalStateCache["reasoningEffort"],
            chatMaxTokens: this.taskStateCache["chatMaxTokens"] || this.globalStateCache["chatMaxTokens"],
            chatThinkingBudgetTokens:
                this.taskStateCache["chatThinkingBudgetTokens"] || this.globalStateCache["chatThinkingBudgetTokens"],
            chatReasoningEffort: this.taskStateCache["chatReasoningEffort"] || this.globalStateCache["chatReasoningEffort"],
            syncMaxTokens: this.taskStateCache["syncMaxTokens"] || this.globalStateCache["syncMaxTokens"],
            syncThinkingBudgetTokens:
                this.taskStateCache["syncThinkingBudgetTokens"] || this.globalStateCache["syncThinkingBudgetTokens"],
            syncReasoningEffort: this.taskStateCache["syncReasoningEffort"] || this.globalStateCache["syncReasoningEffort"],
            vsCodeLmModelSelector:
                this.taskStateCache["vsCodeLmModelSelector"] || this.globalStateCache["vsCodeLmModelSelector"],
            awsBedrockCustomSelected:
                this.taskStateCache["awsBedrockCustomSelected"] || this.globalStateCache["awsBedrockCustomSelected"],
            awsBedrockCustomModelBaseId:
                this.taskStateCache["awsBedrockCustomModelBaseId"] || this.globalStateCache["awsBedrockCustomModelBaseId"],
            openRouterModelInfo: this.taskStateCache["openRouterModelInfo"] || this.globalStateCache["openRouterModelInfo"],
            openAiModelInfo: this.taskStateCache["openAiModelInfo"] || this.globalStateCache["openAiModelInfo"],
            liteLlmModelInfo: this.taskStateCache["liteLlmModelInfo"] || this.globalStateCache["liteLlmModelInfo"],
            requestyModelInfo: this.taskStateCache["requestyModelInfo"] || this.globalStateCache["requestyModelInfo"],
            groqModelInfo: this.taskStateCache["groqModelInfo"] || this.globalStateCache["groqModelInfo"],
            basetenModelInfo: this.taskStateCache["basetenModelInfo"] || this.globalStateCache["basetenModelInfo"],
            huggingFaceModelInfo:
                this.taskStateCache["huggingFaceModelInfo"] || this.globalStateCache["huggingFaceModelInfo"],
            huaweiCloudMaasModelInfo:
                this.taskStateCache["huaweiCloudMaasModelInfo"] || this.globalStateCache["huaweiCloudMaasModelInfo"],
            vercelAiGatewayModelInfo:
                this.taskStateCache["vercelAiGatewayModelInfo"] || this.globalStateCache["vercelAiGatewayModelInfo"],
            ocaModelInfo: this.globalStateCache["ocaModelInfo"],

            // Secrets
            apiKey: this.secretsCache["apiKey"],
            openRouterApiKey: this.secretsCache["openRouterApiKey"],
            contextpickerAccountId: this.secretsCache["contextpickerAccountId"],
            awsAccessKey: this.secretsCache["awsAccessKey"],
            awsSecretKey: this.secretsCache["awsSecretKey"],
            awsSessionToken: this.secretsCache["awsSessionToken"],
            awsBedrockApiKey: this.secretsCache["awsBedrockApiKey"],
            openAiApiKey: this.secretsCache["openAiApiKey"],
            ollamaApiKey: this.secretsCache["ollamaApiKey"],
            geminiApiKey: this.secretsCache["geminiApiKey"],
            openAiNativeApiKey: this.secretsCache["openAiNativeApiKey"],
            deepSeekApiKey: this.secretsCache["deepSeekApiKey"],
            requestyApiKey: this.secretsCache["requestyApiKey"],
            togetherApiKey: this.secretsCache["togetherApiKey"],
            qwenApiKey: this.secretsCache["qwenApiKey"],
            doubaoApiKey: this.secretsCache["doubaoApiKey"],
            mistralApiKey: this.secretsCache["mistralApiKey"],
            liteLlmApiKey: this.secretsCache["liteLlmApiKey"],
            fireworksApiKey: this.secretsCache["fireworksApiKey"],
            asksageApiKey: this.secretsCache["asksageApiKey"],
            xaiApiKey: this.secretsCache["xaiApiKey"],
            sambanovaApiKey: this.secretsCache["sambanovaApiKey"],
            cerebrasApiKey: this.secretsCache["cerebrasApiKey"],
            groqApiKey: this.secretsCache["groqApiKey"],
            basetenApiKey: this.secretsCache["basetenApiKey"],
            moonshotApiKey: this.secretsCache["moonshotApiKey"],
            nebiusApiKey: this.secretsCache["nebiusApiKey"],
            huggingFaceApiKey: this.secretsCache["huggingFaceApiKey"],
            huaweiCloudMaasApiKey: this.secretsCache["huaweiCloudMaasApiKey"],
            difyApiKey: this.secretsCache["difyApiKey"],
            vercelAiGatewayApiKey: this.secretsCache["vercelAiGatewayApiKey"],
            zaiApiKey: this.secretsCache["zaiApiKey"],

            // Global state (with remote config precedence for applicable fields)
            awsRegion:
                this.remoteConfigCache["awsRegion"] || this.taskStateCache["awsRegion"] || this.globalStateCache["awsRegion"],
            awsUseCrossRegionInference:
                this.remoteConfigCache["awsUseCrossRegionInference"] ||
                this.taskStateCache["awsUseCrossRegionInference"] ||
                this.globalStateCache["awsUseCrossRegionInference"],
            awsUseGlobalInference:
                this.remoteConfigCache["awsUseGlobalInference"] ||
                this.taskStateCache["awsUseGlobalInference"] ||
                this.globalStateCache["awsUseGlobalInference"],
            awsBedrockUsePromptCache:
                this.remoteConfigCache["awsBedrockUsePromptCache"] ||
                this.taskStateCache["awsBedrockUsePromptCache"] ||
                this.globalStateCache["awsBedrockUsePromptCache"],
            awsBedrockEndpoint:
                this.remoteConfigCache["awsBedrockEndpoint"] ||
                this.taskStateCache["awsBedrockEndpoint"] ||
                this.globalStateCache["awsBedrockEndpoint"],
            awsProfile: this.taskStateCache["awsProfile"] || this.globalStateCache["awsProfile"],
            awsUseProfile: this.taskStateCache["awsUseProfile"] || this.globalStateCache["awsUseProfile"],
            awsAuthentication: this.taskStateCache["awsAuthentication"] || this.globalStateCache["awsAuthentication"],
            vertexProjectId: this.taskStateCache["vertexProjectId"] || this.globalStateCache["vertexProjectId"],
            vertexRegion: this.taskStateCache["vertexRegion"] || this.globalStateCache["vertexRegion"],
            requestyBaseUrl: this.taskStateCache["requestyBaseUrl"] || this.globalStateCache["requestyBaseUrl"],
            openAiBaseUrl:
                this.remoteConfigCache["openAiBaseUrl"] ||
                this.taskStateCache["openAiBaseUrl"] ||
                this.globalStateCache["openAiBaseUrl"],
            openAiHeaders:
                this.remoteConfigCache["openAiHeaders"] ||
                this.taskStateCache["openAiHeaders"] ||
                this.globalStateCache["openAiHeaders"] ||
                {},
            ollamaBaseUrl: this.taskStateCache["ollamaBaseUrl"] || this.globalStateCache["ollamaBaseUrl"],
            ollamaApiOptionsCtxNum:
                this.taskStateCache["ollamaApiOptionsCtxNum"] || this.globalStateCache["ollamaApiOptionsCtxNum"],
            lmStudioBaseUrl: this.taskStateCache["lmStudioBaseUrl"] || this.globalStateCache["lmStudioBaseUrl"],
            lmStudioMaxTokens: this.taskStateCache["lmStudioMaxTokens"] || this.globalStateCache["lmStudioMaxTokens"],
            anthropicBaseUrl: this.taskStateCache["anthropicBaseUrl"] || this.globalStateCache["anthropicBaseUrl"],
            geminiBaseUrl: this.taskStateCache["geminiBaseUrl"] || this.globalStateCache["geminiBaseUrl"],
            azureApiVersion:
                this.remoteConfigCache["azureApiVersion"] ||
                this.taskStateCache["azureApiVersion"] ||
                this.globalStateCache["azureApiVersion"],
            openRouterProviderSorting:
                this.taskStateCache["openRouterProviderSorting"] || this.globalStateCache["openRouterProviderSorting"],
            liteLlmBaseUrl: this.taskStateCache["liteLlmBaseUrl"] || this.globalStateCache["liteLlmBaseUrl"],
            liteLlmUsePromptCache: this.taskStateCache["liteLlmUsePromptCache"] || this.globalStateCache["liteLlmUsePromptCache"],
            qwenApiLine: this.taskStateCache["qwenApiLine"] || this.globalStateCache["qwenApiLine"],
            moonshotApiLine: this.taskStateCache["moonshotApiLine"] || this.globalStateCache["moonshotApiLine"],
            zaiApiLine: this.taskStateCache["zaiApiLine"] || this.globalStateCache["zaiApiLine"],
            asksageApiUrl: this.taskStateCache["asksageApiUrl"] || this.globalStateCache["asksageApiUrl"],
            requestTimeoutMs: this.taskStateCache["requestTimeoutMs"] || this.globalStateCache["requestTimeoutMs"],
            syncRequestDelayMs: this.taskStateCache["syncRequestDelayMs"] || this.globalStateCache["syncRequestDelayMs"],
            fireworksModelMaxCompletionTokens:
                this.taskStateCache["fireworksModelMaxCompletionTokens"] ||
                this.globalStateCache["fireworksModelMaxCompletionTokens"],
            fireworksModelMaxTokens:
                this.taskStateCache["fireworksModelMaxTokens"] || this.globalStateCache["fireworksModelMaxTokens"],
            sapAiResourceGroup: this.taskStateCache["sapAiResourceGroup"] || this.globalStateCache["sapAiResourceGroup"],
            claudeCodePath: this.taskStateCache["claudeCodePath"] || this.globalStateCache["claudeCodePath"],
            qwenCodeOauthPath: this.taskStateCache["qwenCodeOauthPath"] || this.globalStateCache["qwenCodeOauthPath"],
            difyBaseUrl: this.taskStateCache["difyBaseUrl"] || this.globalStateCache["difyBaseUrl"],
            ocaBaseUrl: this.globalStateCache["ocaBaseUrl"],
            ocaMode: this.globalStateCache["ocaMode"],
        }
    }
}
