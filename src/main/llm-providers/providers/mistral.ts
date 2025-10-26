import { MistralHandler } from '@core/api/providers/mistral'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const mistralProviderModule: ProviderModule = {
    id: 'mistral',
    name: 'Mistral AI',
    configKeys: ['mistralApiKey', 'apiModelId'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'mistralApiKey',
            label: 'Mistral API Key',
            placeholder: 'Enter your Mistral API key'
        },
        {
            type: 'model-select',
            configKey: 'apiModelId',
            label: 'Model'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new MistralHandler({
        onRetryAttempt: config.onRetryAttempt,
        mistralApiKey: config.mistralApiKey,
        apiModelId: config.apiModelId
    })
}
