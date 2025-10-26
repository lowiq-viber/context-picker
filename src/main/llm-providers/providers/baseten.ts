import { BasetenHandler } from '@core/api/providers/baseten'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const basetenProviderModule: ProviderModule = {
	id: "baseten",
	name: "Baseten",
	configKeys: ["basetenApiKey", "basetenModelInfo", "apiModelId"],

	createUIFields: () => [
		{
			type: "password",
			configKey: "basetenApiKey",
			label: "Baseten API Key",
			placeholder: "Enter your Baseten API key",
		},
		{
			type: "text",
			configKey: "apiModelId",
			label: "Model ID",
			placeholder: "e.g., llama-3-70b-instruct",
		},
	],

	createHandler: (config: ApiConfiguration, _context) =>
		new BasetenHandler({
			onRetryAttempt: config.onRetryAttempt,
			basetenApiKey: config.basetenApiKey,
			basetenModelId: config.apiModelId,
			basetenModelInfo: config.basetenModelInfo,
			apiModelId: config.apiModelId,
		}),
}
