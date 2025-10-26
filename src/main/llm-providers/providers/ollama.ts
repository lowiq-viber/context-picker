import { OllamaHandler } from "@core/api/providers/ollama"
import { ApiConfiguration } from "@shared/api"
import { ProviderModule } from "./types"

/**
 * Ollama 프로바이더 모듈
 * 로컬에서 실행되는 Ollama를 통해 오픈소스 모델을 제공하는 프로바이더
 */
export const ollamaProviderModule: ProviderModule = {
	id: "ollama",
	name: "Ollama",
	configKeys: ["ollamaBaseUrl", "apiModelId", "ollamaApiKey"],

	createUIFields: (config: ApiConfiguration) => [
		{
			type: "text",
			configKey: "ollamaBaseUrl",
			label: "Ollama Base URL",
			placeholder: "http://localhost:11434",
		},
		{
			type: "model-select",
			configKey: "apiModelId",
			label: "Model",
		},
		{
			type: "password",
			configKey: "ollamaApiKey",
			label: "API Key (Optional)",
			placeholder: "For authenticated Ollama instances",
		},
	],

	createHandler: (config: ApiConfiguration, _context) => {
		// Validate required configuration
		if (!config.ollamaBaseUrl) {
			throw new Error(
				"Ollama Base URL is required. Please configure it in the settings panel (e.g., http://localhost:11434)."
			)
		}

		if (!config.apiModelId) {
			console.warn(
				"[Ollama] No model ID specified. The handler may use a default model or fail."
			)
		}

		return new OllamaHandler({
			onRetryAttempt: config.onRetryAttempt,
			ollamaBaseUrl: config.ollamaBaseUrl,
			ollamaModelId: config.apiModelId,
			ollamaApiKey: config.ollamaApiKey,
			ollamaApiOptionsCtxNum: config.ollamaApiOptionsCtxNum,
			requestTimeoutMs: config.requestTimeoutMs,
		})
	},
}
