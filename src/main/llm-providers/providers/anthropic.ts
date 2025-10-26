import { AnthropicHandler } from "@core/api/providers/anthropic"
import { ApiConfiguration } from "@shared/api"
import { ProviderModule } from "./types"

/**
 * Anthropic 프로바이더 모듈
 * Claude 모델을 제공하는 Anthropic API 프로바이더
 */
export const anthropicProviderModule: ProviderModule = {
	id: "anthropic",
	name: "Anthropic",
	configKeys: ["apiKey", "apiModelId", "anthropicBaseUrl", "thinkingBudgetTokens"],

	createUIFields: (config: ApiConfiguration) => [
		{
			type: "password",
			configKey: "apiKey",
			label: "Anthropic API Key",
			placeholder: "Enter your Anthropic API key",
		},
		{
			type: "model-select",
			configKey: "apiModelId",
			label: "Model",
		},
		{
			type: "text",
			configKey: "anthropicBaseUrl",
			label: "Base URL (Optional)",
			placeholder: "https://api.anthropic.com",
		},
		{
			type: "number",
			configKey: "thinkingBudgetTokens",
			label: "Thinking Budget Tokens (Optional)",
			placeholder: "0",
			min: 0,
			max: 100000,
		},
	],

	createHandler: (config: ApiConfiguration, _context) => {
		// Validate required configuration
		if (!config.apiKey) {
			throw new Error(
				"Anthropic API key is required. Please configure it in the settings panel."
			)
		}

		if (!config.apiModelId) {
			console.warn(
				"[Anthropic] No model ID specified. The handler may use a default model or fail."
			)
		}

		return new AnthropicHandler({
			onRetryAttempt: config.onRetryAttempt,
			apiKey: config.apiKey,
			apiModelId: config.apiModelId,
			anthropicBaseUrl: config.anthropicBaseUrl,
			thinkingBudgetTokens: config.thinkingBudgetTokens,
		})
	},
}
