import { AskSageHandler } from '@core/api/providers/asksage'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const asksageProviderModule: ProviderModule = {
    id: 'asksage',
    name: 'AskSage',
    configKeys: ['asksageApiKey', 'asksageApiUrl', 'apiModelId'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'asksageApiKey',
            label: 'AskSage API Key',
            placeholder: 'Enter your AskSage API key'
        },
        {
            type: 'text',
            configKey: 'asksageApiUrl',
            label: 'API URL (Optional)',
            placeholder: 'https://api.asksage.ai'
        },
        {
            type: 'model-select',
            configKey: 'apiModelId',
            label: 'Model'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new AskSageHandler({
        onRetryAttempt: config.onRetryAttempt,
        asksageApiKey: config.asksageApiKey,
        asksageApiUrl: config.asksageApiUrl,
        apiModelId: config.apiModelId
    })
}
