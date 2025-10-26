import { TogetherHandler } from '@core/api/providers/together'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const togetherProviderModule: ProviderModule = {
    id: 'together',
    name: 'Together AI',
    configKeys: ['togetherApiKey', 'apiModelId'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'togetherApiKey',
            label: 'Together AI API Key',
            placeholder: 'Enter your Together AI API key'
        },
        {
            type: 'text',
            configKey: 'apiModelId',
            label: 'Model ID',
            placeholder: 'e.g., meta-llama/Llama-3-70b-chat-hf'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new TogetherHandler({
        onRetryAttempt: config.onRetryAttempt,
        togetherApiKey: config.togetherApiKey,
        togetherModelId: config.apiModelId
    })
}
