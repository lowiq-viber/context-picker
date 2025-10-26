import { FireworksHandler } from '@core/api/providers/fireworks'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const fireworksProviderModule: ProviderModule = {
    id: 'fireworks',
    name: 'Fireworks AI',
    configKeys: ['fireworksApiKey', 'apiModelId', 'fireworksModelMaxCompletionTokens', 'fireworksModelMaxTokens'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'fireworksApiKey',
            label: 'Fireworks API Key',
            placeholder: 'Enter your Fireworks API key'
        },
        {
            type: 'text',
            configKey: 'apiModelId',
            label: 'Model ID',
            placeholder: 'e.g., accounts/fireworks/models/llama-v3-70b-instruct'
        },
        {
            type: 'number',
            configKey: 'fireworksModelMaxCompletionTokens',
            label: 'Max Completion Tokens (Optional)',
            placeholder: '4096',
            min: 1
        },
        {
            type: 'number',
            configKey: 'fireworksModelMaxTokens',
            label: 'Max Tokens (Optional)',
            placeholder: '8192',
            min: 1
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new FireworksHandler({
        onRetryAttempt: config.onRetryAttempt,
        fireworksApiKey: config.fireworksApiKey,
        fireworksModelId: config.apiModelId,
        fireworksModelMaxCompletionTokens: config.fireworksModelMaxCompletionTokens,
        fireworksModelMaxTokens: config.fireworksModelMaxTokens
    })
}
