import { SambanovaHandler } from '@core/api/providers/sambanova'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const sambanovaProviderModule: ProviderModule = {
    id: 'sambanova',
    name: 'SambaNova',
    configKeys: ['sambanovaApiKey', 'apiModelId'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'sambanovaApiKey',
            label: 'SambaNova API Key',
            placeholder: 'Enter your SambaNova API key'
        },
        {
            type: 'model-select',
            configKey: 'apiModelId',
            label: 'Model'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new SambanovaHandler({
        onRetryAttempt: config.onRetryAttempt,
        sambanovaApiKey: config.sambanovaApiKey,
        apiModelId: config.apiModelId
    })
}
