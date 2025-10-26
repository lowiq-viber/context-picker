import { DeepSeekHandler } from '@core/api/providers/deepseek'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const deepseekProviderModule: ProviderModule = {
    id: 'deepseek',
    name: 'DeepSeek',
    configKeys: ['deepSeekApiKey', 'apiModelId'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'deepSeekApiKey',
            label: 'DeepSeek API Key',
            placeholder: 'Enter your DeepSeek API key'
        },
        {
            type: 'model-select',
            configKey: 'apiModelId',
            label: 'Model'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new DeepSeekHandler({
        onRetryAttempt: config.onRetryAttempt,
        deepSeekApiKey: config.deepSeekApiKey,
        apiModelId: config.apiModelId
    })
}
