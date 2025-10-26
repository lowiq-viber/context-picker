import { LiteLlmHandler } from '@core/api/providers/litellm'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const litellmProviderModule: ProviderModule = {
    id: 'litellm',
    name: 'LiteLLM',
    configKeys: ['liteLlmApiKey', 'liteLlmBaseUrl', 'apiModelId', 'liteLlmModelInfo', 'thinkingBudgetTokens', 'liteLlmUsePromptCache'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'liteLlmApiKey',
            label: 'LiteLLM API Key',
            placeholder: 'Enter your LiteLLM API key'
        },
        {
            type: 'text',
            configKey: 'liteLlmBaseUrl',
            label: 'Base URL (Optional)',
            placeholder: 'http://localhost:4000'
        },
        {
            type: 'text',
            configKey: 'apiModelId',
            label: 'Model ID',
            placeholder: 'e.g., gpt-4'
        },
        {
            type: 'checkbox',
            configKey: 'liteLlmUsePromptCache',
            label: 'Use Prompt Cache'
        },
        {
            type: 'number',
            configKey: 'thinkingBudgetTokens',
            label: 'Thinking Budget Tokens (Optional)',
            placeholder: '0',
            min: 0
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => {
        // Validate required configuration
        if (!config.liteLlmApiKey) {
            throw new Error(
                'LiteLLM API key is required. Please configure it in the settings panel.'
            )
        }

        if (!config.apiModelId) {
            console.warn(
                '[LiteLLM] No model ID specified. The handler may use a default model or fail.'
            )
        }

        return new LiteLlmHandler({
            onRetryAttempt: config.onRetryAttempt,
            liteLlmApiKey: config.liteLlmApiKey,
            liteLlmBaseUrl: config.liteLlmBaseUrl,
            liteLlmModelId: config.apiModelId,
            liteLlmModelInfo: config.liteLlmModelInfo,
            thinkingBudgetTokens: config.thinkingBudgetTokens,
            liteLlmUsePromptCache: config.liteLlmUsePromptCache,
            ulid: config.ulid
        })
    }
}
