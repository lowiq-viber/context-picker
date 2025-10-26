import { OpenAiNativeHandler } from "@core/api/providers/openai-native"
import { ApiConfiguration } from "@shared/api"
import { ProviderModule } from "./types"

/**
 * OpenAI Native 프로바이더 모듈
 * OpenAI의 o1, o3 등 추론 모델을 제공하는 프로바이더
 */
export const openaiNativeProviderModule: ProviderModule = {
	id: "openai-native",
	name: "OpenAI Native",
	configKeys: ["openAiNativeApiKey", "apiModelId", "reasoningEffort"],

	createUIFields: (config: ApiConfiguration) => [
		{
			type: "password",
			configKey: "openAiNativeApiKey",
			label: "OpenAI API Key",
			placeholder: "Enter your OpenAI API key",
		},
		{
			type: "model-select",
			configKey: "apiModelId",
			label: "Model",
		},
		{
			type: "select",
			configKey: "reasoningEffort",
			label: "Reasoning Effort",
			options: [
				{ value: "low", label: "Low" },
				{ value: "medium", label: "Medium" },
				{ value: "high", label: "High" },
			],
		},
	],

	createHandler: (config: ApiConfiguration, _context) => {
		// Validate required configuration
		if (!config.openAiNativeApiKey) {
			throw new Error(
				"OpenAI API key is required. Please configure it in the settings panel."
			)
		}

		if (!config.apiModelId) {
			console.warn(
				"[OpenAI Native] No model ID specified. The handler may use a default model or fail."
			)
		}

		return new OpenAiNativeHandler({
			onRetryAttempt: config.onRetryAttempt,
			openAiNativeApiKey: config.openAiNativeApiKey,
			apiModelId: config.apiModelId,
			maxTokens: config.maxTokens,
			reasoningEffort: config.reasoningEffort,
		})
	},
}
