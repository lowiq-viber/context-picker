import { ZAiHandler } from '@core/api/providers/zai'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const zaiProviderModule: ProviderModule = {
    id: 'zai',
    name: 'Z AI (Zhipu)',
    configKeys: ['zaiApiKey', 'zaiApiLine', 'apiModelId'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'zaiApiKey',
            label: 'Z AI API Key',
            placeholder: 'Enter your Z AI API key'
        },
        {
            type: 'select',
            configKey: 'zaiApiLine',
            label: 'API Region',
            options: [
                { value: 'china', label: 'China (Mainland)' },
                { value: 'international', label: 'International' }
            ]
        },
        {
            type: 'model-select',
            configKey: 'apiModelId',
            label: 'Model'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new ZAiHandler({
        onRetryAttempt: config.onRetryAttempt,
        zaiApiKey: config.zaiApiKey,
        zaiApiLine: config.zaiApiLine,
        apiModelId: config.apiModelId
    })
}
