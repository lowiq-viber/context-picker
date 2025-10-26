import { OpenAiHandler } from "@core/api/providers/openai"
import { ApiConfiguration } from "@shared/api"
import { ProviderModule } from "./types"

/**
 * OpenAI 프로바이더 모듈
 * GPT 모델을 제공하는 OpenAI API 프로바이더
 */
export const openaiProviderModule: ProviderModule = {
	id: "openai",
	name: "OpenAI",
	configKeys: ["openAiApiKey", "apiModelId", "openAiBaseUrl", "reasoningEffort"],

	createUIFields: (config: ApiConfiguration) => [
		{
			type: "password",
			configKey: "openAiApiKey",
			label: "OpenAI API Key",
			placeholder: "Enter your OpenAI API key",
		},
		{
			type: "model-select",
			configKey: "apiModelId",
			label: "Model",
		},
		{
			type: "text",
			configKey: "openAiBaseUrl",
			label: "Base URL (Optional)",
			placeholder: "https://api.openai.com/v1",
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
	],

	createHandler: (config: ApiConfiguration, _context) => {
		// Validate required configuration
		if (!config.openAiApiKey) {
			throw new Error(
				"OpenAI API key is required. Please configure it in the settings panel."
			)
		}

		if (!config.apiModelId) {
			console.warn(
				"[OpenAI] No model ID specified. The handler may use a default model or fail."
			)
		}

		return new OpenAiHandler({
			onRetryAttempt: config.onRetryAttempt,
			openAiApiKey: config.openAiApiKey,
			openAiModelId: config.apiModelId,
			openAiBaseUrl: config.openAiBaseUrl,
			azureApiVersion: config.azureApiVersion,
			openAiHeaders: config.openAiHeaders,
			openAiModelInfo: config.openAiModelInfo,
			maxTokens: config.maxTokens,
			reasoningEffort: config.reasoningEffort,
		})
	},
}
