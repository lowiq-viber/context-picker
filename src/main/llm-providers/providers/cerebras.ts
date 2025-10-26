import { CerebrasHandler } from '@core/api/providers/cerebras'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const cerebrasProviderModule: ProviderModule = {
    id: 'cerebras',
    name: 'Cerebras',
    configKeys: ['cerebrasApiKey', 'apiModelId'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'cerebrasApiKey',
            label: 'Cerebras API Key',
            placeholder: 'Enter your Cerebras API key'
        },
        {
            type: 'model-select',
            configKey: 'apiModelId',
            label: 'Model'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new CerebrasHandler({
        onRetryAttempt: config.onRetryAttempt,
        cerebrasApiKey: config.cerebrasApiKey,
        apiModelId: config.apiModelId
    })
}
