import { LmStudioHandler } from '@core/api/providers/lmstudio'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const lmstudioProviderModule: ProviderModule = {
    id: 'lmstudio',
    name: 'LM Studio',
    configKeys: ['lmStudioBaseUrl', 'apiModelId', 'lmStudioMaxTokens'],
    
    createUIFields: (config) => [
        {
            type: 'text',
            configKey: 'lmStudioBaseUrl',
            label: 'Base URL (Optional)',
            placeholder: 'http://localhost:1234'
        },
        {
            type: 'text',
            configKey: 'apiModelId',
            label: 'Model ID',
            placeholder: 'Local model name'
        },
        {
            type: 'text',
            configKey: 'lmStudioMaxTokens',
            label: 'Max Tokens (Optional)',
            placeholder: '4096'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new LmStudioHandler({
        onRetryAttempt: config.onRetryAttempt,
        lmStudioBaseUrl: config.lmStudioBaseUrl,
        lmStudioModelId: config.apiModelId,
        lmStudioMaxTokens: config.lmStudioMaxTokens
    })
}
