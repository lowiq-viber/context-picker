import { Anthropic } from "@anthropic-ai/sdk"
import { ApiConfiguration, ModelInfo } from "@shared/api"
import { providerRegistry } from "../../providers/registry"
import type { ProviderModule, ProviderHandlerContext } from "../../providers/types"
import { ApiStream, ApiStreamUsageChunk } from "./transform/stream"

export type CommonApiHandlerOptions = {
	onRetryAttempt?: ApiConfiguration["onRetryAttempt"]
}

export interface ApiHandler {
	createMessage(systemPrompt: string, messages: Anthropic.Messages.MessageParam[], abortSignal?: AbortSignal): ApiStream
	getModel(): ApiHandlerModel
	getApiStreamUsage?(): Promise<ApiStreamUsageChunk | undefined>
}

export interface ApiHandlerModel {
	id: string
	info: ModelInfo
}

export interface ApiProviderInfo {
	providerId: string
	model: ApiHandlerModel
	customPrompt?: string // "compact"
	autoCondenseThreshold?: number // 0-1 range
}

export interface SingleCompletionHandler {
	completePrompt(prompt: string): Promise<string>
}

const DEFAULT_PROVIDER_ID = "anthropic"

function resolveProviderModule(providerId: string | undefined): ProviderModule {
	if (providerId) {
		const module = providerRegistry.get(providerId)
		if (module) {
			return module
		}

		console.warn(`[LLM] Unknown provider '${providerId}'. Falling back to '${DEFAULT_PROVIDER_ID}'.`)
	}

	const fallback = providerRegistry.get(DEFAULT_PROVIDER_ID)
	if (!fallback) {
		throw new Error(
			`Provider registry does not contain the default provider '${DEFAULT_PROVIDER_ID}'. Please ensure it is registered.`,
		)
	}

	return fallback
}

function createProviderHandler(configuration: ApiConfiguration, context: ProviderHandlerContext): ApiHandler {
	const module = resolveProviderModule(configuration.apiProvider)
	return module.createHandler(configuration, context)
}

export function buildApiHandler(
	configuration: ApiConfiguration,
	modelType?: 'chat' | 'sync'
): ApiHandler {
	console.log(`buildApiHandler called with provider: ${configuration.apiProvider}, modelType: ${modelType}`)

	// Create a model-specific configuration that merges model-specific settings with global fallbacks
	const effectiveConfig: ApiConfiguration = {
		...configuration,
		// Override with model-specific settings (chat or sync), falling back to global settings
		maxTokens: modelType === 'chat'
			? (configuration.chatMaxTokens ?? configuration.maxTokens)
			: modelType === 'sync'
			? (configuration.syncMaxTokens ?? configuration.maxTokens)
			: configuration.maxTokens,
		thinkingBudgetTokens: modelType === 'chat'
			? (configuration.chatThinkingBudgetTokens ?? configuration.thinkingBudgetTokens)
			: modelType === 'sync'
			? (configuration.syncThinkingBudgetTokens ?? configuration.thinkingBudgetTokens)
			: configuration.thinkingBudgetTokens,
		reasoningEffort: modelType === 'chat'
			? (configuration.chatReasoningEffort ?? configuration.reasoningEffort)
			: modelType === 'sync'
			? (configuration.syncReasoningEffort ?? configuration.reasoningEffort)
			: configuration.reasoningEffort,
	}

	const context: ProviderHandlerContext = {
		commonOptions: {
			onRetryAttempt: effectiveConfig.onRetryAttempt,
		},
	}

	// Validate thinking budget tokens against model's maxTokens to prevent API errors
	// wrapped in a try-catch for safety, but this should never throw
	try {
		const thinkingBudgetTokens = effectiveConfig.thinkingBudgetTokens

		if (thinkingBudgetTokens && thinkingBudgetTokens > 0) {
			const handler = createProviderHandler(effectiveConfig, context)

			const modelInfo = handler.getModel().info
			if (modelInfo?.maxTokens && modelInfo.maxTokens > 0 && thinkingBudgetTokens > modelInfo.maxTokens) {
				const clippedValue = modelInfo.maxTokens - 1
				// Update the effective configuration
				effectiveConfig.thinkingBudgetTokens = clippedValue
			} else {
				return handler // don't rebuild unless its necessary
			}
		}
	} catch (error) {
		console.error("buildApiHandler error:", error)
	}

	return createProviderHandler(effectiveConfig, context)
}
