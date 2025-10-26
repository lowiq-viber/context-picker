import { GeminiHandler } from "@core/api/providers/gemini"
import { ApiConfiguration } from "@shared/api"
import { ProviderModule } from "./types"

/**
 * Gemini 프로바이더 모듈
 * Google Gemini API를 통해 Gemini 모델을 제공하는 프로바이더
 */
export const geminiProviderModule: ProviderModule = {
	id: "gemini",
	name: "Google Gemini",
	configKeys: ["geminiApiKey", "apiModelId", "geminiBaseUrl", "maxTokens", "thinkingBudgetTokens"],

	createUIFields: (config: ApiConfiguration) => [
		{
			type: "password",
			configKey: "geminiApiKey",
			label: "Gemini API Key",
			placeholder: "Enter your Gemini API key",
		},
		{
			type: "model-select",
			configKey: "apiModelId",
			label: "Model",
		},
		{
			type: "text",
			configKey: "geminiBaseUrl",
			label: "Base URL (Optional)",
			placeholder: "https://generativelanguage.googleapis.com",
		},
		{
			type: "number",
			configKey: "thinkingBudgetTokens",
			label: "Thinking Budget Tokens (Optional)",
			placeholder: "0",
			min: 0,
		},
	],

	createHandler: (config: ApiConfiguration, _context) => {
		// Validate required configuration
		if (!config.geminiApiKey) {
			throw new Error(
				"Gemini API key is required. Please configure it in the settings panel."
			)
		}

		if (!config.apiModelId) {
			console.warn(
				"[Gemini] No model ID specified. The handler may use a default model or fail."
			)
		}

		return new GeminiHandler({
			onRetryAttempt: config.onRetryAttempt,
			vertexProjectId: config.vertexProjectId,
			vertexRegion: config.vertexRegion,
			geminiApiKey: config.geminiApiKey,
			apiModelId: config.apiModelId,
			geminiBaseUrl: config.geminiBaseUrl,
			maxTokens: config.maxTokens,
			thinkingBudgetTokens: config.thinkingBudgetTokens,
			ulid: config.ulid,
		})
	},
}
