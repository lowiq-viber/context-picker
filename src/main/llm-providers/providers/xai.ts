import { XAIHandler } from '@core/api/providers/xai'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const xaiProviderModule: ProviderModule = {
    id: 'xai',
    name: 'xAI (Grok)',
    configKeys: ['xaiApiKey', 'reasoningEffort', 'apiModelId'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'xaiApiKey',
            label: 'xAI API Key',
            placeholder: 'Enter your xAI API key'
        },
        {
            type: 'select',
            configKey: 'reasoningEffort',
            label: 'Reasoning Effort (Optional)',
            options: [
                { value: 'low', label: 'Low' },
                { value: 'medium', label: 'Medium' },
                { value: 'high', label: 'High' }
            ]
        },
        {
            type: 'model-select',
            configKey: 'apiModelId',
            label: 'Model'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new XAIHandler({
        onRetryAttempt: config.onRetryAttempt,
        xaiApiKey: config.xaiApiKey,
        reasoningEffort: config.reasoningEffort,
        apiModelId: config.apiModelId
    })
}
