import { ElectronStateManager } from '../storage/ElectronStateManager'
import { buildApiHandler, ApiHandler } from './index'
import {
	ApiConfiguration,
	ModelInfo,
	anthropicModels,
	geminiModels,
	openAiNativeModels,
	openRouterDefaultModelId,
	openRouterDefaultModelInfo,
} from '@shared/api'
import { SecretKey } from '@shared/storage/state-keys'

/**
 * Central API service for managing AI provider interactions
 * Provides a clean interface for creating and managing API handlers
 * 
 * This service acts as a facade over the complex API handler creation logic,
 * making it easy to integrate into any Electron application.
 */
export class ApiService {
	private stateManager: ElectronStateManager

	// List of keys that should be stored as secrets
	private readonly SECRET_KEYS: Set<string> = new Set([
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
		'ocaApiKey',
		'ocaRefreshToken',
	])

	constructor(stateManager: ElectronStateManager) {
		this.stateManager = stateManager
	}

	/**
	 * Create an API handler based on current configuration
	 * @param modelType - Optional model type ('chat' or 'sync') to use model-specific settings
	 * @returns ApiHandler instance configured for the selected provider
	 */
	public createMessageHandler(modelType?: 'chat' | 'sync'): ApiHandler {
		const config = this.stateManager.getApiConfiguration()
		return buildApiHandler(config, modelType)
	}

	/**
	 * Get current API configuration
	 */
	public getApiConfiguration(): ApiConfiguration {
		return this.stateManager.getApiConfiguration()
	}

	/**
	 * Update API configuration
	 */
	public setApiConfiguration(config: ApiConfiguration): void {
		this.stateManager.setApiConfiguration(config)
	}

	/**
	 * Get a specific setting value
	 */
	public getSetting<K extends string>(key: K): any {
		return this.stateManager.getGlobalSettingsKey(key as any)
	}

	/**
	 * Set a specific setting value
	 * Automatically determines if the key should be stored as a secret
	 */
	public setSetting<K extends string>(key: K, value: any): void {
		// Check if this key should be stored as a secret
		if (this.SECRET_KEYS.has(key)) {
			this.stateManager.setSecret(key as SecretKey, value)
		} else {
			this.stateManager.setGlobalState(key as any, value)
		}
	}

	/**
	 * Resolve full model information for a provider/model pair.
	 * Falls back to known static metadata when cached state does not include it.
	 */
	public getProviderModelInfo(providerId: string, modelId: string): ModelInfo | undefined {
		const normalizedProviderId = providerId?.trim().toLowerCase()
		const trimmedModelId = modelId?.trim()

		if (!normalizedProviderId || !trimmedModelId) {
			return undefined
		}

		const config = this.stateManager.getApiConfiguration()

		switch (normalizedProviderId) {
			case 'anthropic':
				return this.lookupModelInfo(trimmedModelId, anthropicModels)
			case 'gemini':
				return this.lookupModelInfo(trimmedModelId, geminiModels)
			case 'openai': {
				if (
					config.apiProvider === 'openai' &&
					config.apiModelId &&
					this.haveMatchingModelIds(config.apiModelId, trimmedModelId) &&
					config.openAiModelInfo
				) {
					return config.openAiModelInfo
				}
				return this.lookupModelInfo(trimmedModelId, openAiNativeModels)
			}
			case 'openrouter': {
				const fromConfig =
					config.apiProvider === 'openrouter' &&
					config.apiModelId &&
					this.haveMatchingModelIds(config.apiModelId, trimmedModelId) &&
					config.openRouterModelInfo
						? config.openRouterModelInfo
						: undefined

				return fromConfig ?? this.resolveOpenRouterModelInfo(trimmedModelId)
			}
			default:
				return undefined
		}
	}

	private resolveOpenRouterModelInfo(modelId: string): ModelInfo | undefined {
		if (this.haveMatchingModelIds(modelId, openRouterDefaultModelId)) {
			return openRouterDefaultModelInfo
		}

		const [vendor, vendorModelId] = modelId.split('/', 2)
		if (!vendorModelId) {
			return undefined
		}

		switch (vendor.toLowerCase()) {
			case 'anthropic':
				return this.lookupModelInfo(vendorModelId, anthropicModels)
			case 'google':
			case 'google-ai':
			case 'gemini':
				return this.lookupModelInfo(vendorModelId, geminiModels)
			case 'openai':
				return this.lookupModelInfo(vendorModelId, openAiNativeModels)
			default:
				return undefined
		}
	}

	private lookupModelInfo(modelId: string, modelMap: Record<string, ModelInfo>): ModelInfo | undefined {
		const direct = modelMap[modelId]
		if (direct) {
			return direct
		}

		const normalizedTarget = this.normalizeModelKey(modelId)
		return Object.entries(modelMap).find(
			([key]) => this.normalizeModelKey(key) === normalizedTarget,
		)?.[1]
	}

	private haveMatchingModelIds(a: string, b: string): boolean {
		return this.normalizeModelKey(a) === this.normalizeModelKey(b)
	}

	private normalizeModelKey(id: string): string {
		return id.trim().toLowerCase().replace(/[^a-z0-9]/g, '')
	}
}
