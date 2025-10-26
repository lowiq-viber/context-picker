import { NebiusHandler } from '@core/api/providers/nebius'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const nebiusProviderModule: ProviderModule = {
    id: 'nebius',
    name: 'Nebius AI',
    configKeys: ['nebiusApiKey', 'apiModelId'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'nebiusApiKey',
            label: 'Nebius API Key',
            placeholder: 'Enter your Nebius API key'
        },
        {
            type: 'model-select',
            configKey: 'apiModelId',
            label: 'Model'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new NebiusHandler({
        onRetryAttempt: config.onRetryAttempt,
        nebiusApiKey: config.nebiusApiKey,
        apiModelId: config.apiModelId
    })
}
