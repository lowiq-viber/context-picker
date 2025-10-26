import { QwenHandler } from '@core/api/providers/qwen'
import type { ApiConfiguration } from '@shared/api'
import { QwenApiRegions } from '@shared/api'
import { ProviderModule } from './types'

export const qwenProviderModule: ProviderModule = {
    id: 'qwen',
    name: 'Qwen (Alibaba)',
    configKeys: ['qwenApiKey', 'qwenApiLine', 'apiModelId', 'thinkingBudgetTokens'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'qwenApiKey',
            label: 'Alibaba API Key',
            placeholder: 'Enter your Alibaba API key'
        },
        {
            type: 'select',
            configKey: 'qwenApiLine',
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
        },
        {
            type: 'number',
            configKey: 'thinkingBudgetTokens',
            label: 'Thinking Budget Tokens (Optional)',
            placeholder: '0',
            min: 0
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) =>
        new QwenHandler({
            onRetryAttempt: config.onRetryAttempt,
            qwenApiKey: config.qwenApiKey,
            qwenApiLine:
                config.qwenApiLine === QwenApiRegions.INTERNATIONAL ? QwenApiRegions.INTERNATIONAL : QwenApiRegions.CHINA,
            apiModelId: config.apiModelId,
            thinkingBudgetTokens: config.thinkingBudgetTokens
        })
}
