import { RequestyHandler } from '@core/api/providers/requesty'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const requestyProviderModule: ProviderModule = {
    id: 'requesty',
    name: 'Requesty',
    configKeys: ['requestyBaseUrl', 'requestyApiKey', 'reasoningEffort', 'thinkingBudgetTokens', 'apiModelId', 'requestyModelInfo'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'requestyApiKey',
            label: 'Requesty API Key',
            placeholder: 'Enter your Requesty API key'
        },
        {
            type: 'text',
            configKey: 'requestyBaseUrl',
            label: 'Base URL (Optional)',
            placeholder: 'https://api.requesty.ai'
        },
        {
            type: 'text',
            configKey: 'apiModelId',
            label: 'Model ID',
            placeholder: 'e.g., anthropic/claude-sonnet-4.5'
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
            type: 'number',
            configKey: 'thinkingBudgetTokens',
            label: 'Thinking Budget Tokens (Optional)',
            placeholder: '0',
            min: 0
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new RequestyHandler({
        onRetryAttempt: config.onRetryAttempt,
        requestyBaseUrl: config.requestyBaseUrl,
        requestyApiKey: config.requestyApiKey,
        reasoningEffort: config.reasoningEffort,
        thinkingBudgetTokens: config.thinkingBudgetTokens,
        requestyModelId: config.apiModelId,
        requestyModelInfo: config.requestyModelInfo
    })
}
