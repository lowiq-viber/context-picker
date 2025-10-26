import { OpenRouterHandler } from "@core/api/providers/openrouter"
import { ApiConfiguration } from "@shared/api"
import { ProviderModule } from "./types"

/**
 * OpenRouter 프로바이더 모듈
 * 다양한 AI 모델에 대한 통합 액세스를 제공하는 OpenRouter API 프로바이더
 */
export const openrouterProviderModule: ProviderModule = {
	id: "openrouter",
	name: "OpenRouter",
	configKeys: ["openRouterApiKey", "apiModelId", "reasoningEffort", "thinkingBudgetTokens"],

	createUIFields: (config: ApiConfiguration) => [
		{
			type: "password",
			configKey: "openRouterApiKey",
			label: "OpenRouter API Key",
			placeholder: "Enter your OpenRouter API key",
		},
		{
			type: "model-select",
			configKey: "apiModelId",
			label: "Model",
		},
		{
			type: "select",
			configKey: "reasoningEffort",
			label: "Reasoning Effort (Optional)",
			options: [
				{ value: "low", label: "Low" },
				{ value: "medium", label: "Medium" },
				{ value: "high", label: "High" },
			],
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
		if (!config.openRouterApiKey) {
			throw new Error(
				"OpenRouter API key is required. Please configure it in the settings panel."
			)
		}

		if (!config.apiModelId) {
			console.warn(
				"[OpenRouter] No model ID specified. The handler may use a default model or fail."
			)
		}

		return new OpenRouterHandler({
			onRetryAttempt: config.onRetryAttempt,
			openRouterApiKey: config.openRouterApiKey,
			openRouterModelId: config.apiModelId,
			openRouterModelInfo: config.openRouterModelInfo,
			openRouterProviderSorting: config.openRouterProviderSorting,
			reasoningEffort: config.reasoningEffort,
			thinkingBudgetTokens: config.thinkingBudgetTokens,
		})
	},
}
