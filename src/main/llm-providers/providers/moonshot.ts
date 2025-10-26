import { MoonshotHandler } from '@core/api/providers/moonshot'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const moonshotProviderModule: ProviderModule = {
    id: 'moonshot',
    name: 'Moonshot AI',
    configKeys: ['moonshotApiKey', 'moonshotApiLine', 'apiModelId'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'moonshotApiKey',
            label: 'Moonshot API Key',
            placeholder: 'Enter your Moonshot API key'
        },
        {
            type: 'select',
            configKey: 'moonshotApiLine',
            label: 'API Region',
            options: [
                { value: 'china', label: 'China' },
                { value: 'international', label: 'International' }
            ]
        },
        {
            type: 'model-select',
            configKey: 'apiModelId',
            label: 'Model'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new MoonshotHandler({
        onRetryAttempt: config.onRetryAttempt,
        moonshotApiKey: config.moonshotApiKey,
        moonshotApiLine: config.moonshotApiLine,
        apiModelId: config.apiModelId
    })
}
