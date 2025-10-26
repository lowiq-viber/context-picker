import { contextpickerHandler } from '@core/api/providers/contextpicker'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const contextpickerProviderModule: ProviderModule = {
    id: 'contextpicker',
    name: 'contextpicker',
    configKeys: ['contextpickerAccountId', 'openRouterModelInfo', 'openRouterProviderSorting', 'reasoningEffort', 'thinkingBudgetTokens'],
    
    createUIFields: (config) => [
        {
            type: 'text',
            configKey: 'contextpickerAccountId',
            label: 'contextpicker Account ID',
            placeholder: 'Your contextpicker account ID'
        },
        {
            type: 'text',
            configKey: 'openRouterProviderSorting',
            label: 'Provider Sorting (Optional)',
            placeholder: 'e.g., Anthropic,OpenAI'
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
    
    createHandler: (config: ApiConfiguration, _context) => new contextpickerHandler({
        contextpickerAccountId: config.contextpickerAccountId,
        openRouterModelInfo: config.openRouterModelInfo,
        openRouterProviderSorting: config.openRouterProviderSorting,
        reasoningEffort: config.reasoningEffort,
        thinkingBudgetTokens: config.thinkingBudgetTokens
    })
}
