import { VertexHandler } from "@core/api/providers/vertex"
import { ApiConfiguration } from "@shared/api"
import { ProviderModule } from "./types"

/**
 * Vertex AI 프로바이더 모듈
 * Google Cloud Vertex AI를 통해 Claude 및 Gemini 모델을 제공하는 프로바이더
 */
export const vertexProviderModule: ProviderModule = {
	id: "vertex",
	name: "Vertex AI",
	configKeys: ["vertexProjectId", "vertexRegion", "apiModelId", "thinkingBudgetTokens"],

	createUIFields: (config: ApiConfiguration) => [
		{
			type: "text",
			configKey: "vertexProjectId",
			label: "Vertex Project ID",
			placeholder: "Enter your GCP project ID",
		},
		{
			type: "text",
			configKey: "vertexRegion",
			label: "Vertex Region",
			placeholder: "us-central1",
		},
		{
			type: "model-select",
			configKey: "apiModelId",
			label: "Model",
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
		if (!config.vertexProjectId) {
			throw new Error(
				"Vertex Project ID is required. Please configure it in the settings panel."
			)
		}

		if (!config.vertexRegion) {
			throw new Error(
				"Vertex Region is required. Please configure it in the settings panel."
			)
		}

		if (!config.apiModelId) {
			console.warn(
				"[Vertex] No model ID specified. The handler may use a default model or fail."
			)
		}

		return new VertexHandler({
			onRetryAttempt: config.onRetryAttempt,
			vertexProjectId: config.vertexProjectId,
			vertexRegion: config.vertexRegion,
			apiModelId: config.apiModelId,
			thinkingBudgetTokens: config.thinkingBudgetTokens,
			geminiApiKey: config.geminiApiKey,
			geminiBaseUrl: config.geminiBaseUrl,
			ulid: config.ulid,
		})
	},
}
