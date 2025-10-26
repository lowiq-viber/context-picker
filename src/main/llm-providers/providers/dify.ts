import { DifyHandler } from '@core/api/providers/dify'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const difyProviderModule: ProviderModule = {
    id: 'dify',
    name: 'Dify',
    configKeys: ['difyApiKey', 'difyBaseUrl'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'difyApiKey',
            label: 'Dify API Key',
            placeholder: 'Enter your Dify API key'
        },
        {
            type: 'text',
            configKey: 'difyBaseUrl',
            label: 'Base URL (Optional)',
            placeholder: 'https://api.dify.ai/v1'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new DifyHandler({
        difyApiKey: config.difyApiKey,
        difyBaseUrl: config.difyBaseUrl
    })
}
