import { QwenCodeHandler } from '@core/api/providers/qwen-code'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const qwenCodeProviderModule: ProviderModule = {
    id: 'qwen-code',
    name: 'Qwen Code',
    configKeys: ['qwenCodeOauthPath', 'apiModelId'],
    
    createUIFields: (config) => [
        {
            type: 'text',
            configKey: 'qwenCodeOauthPath',
            label: 'OAuth Credentials Path (Optional)',
            placeholder: '~/.qwen/oauth_creds.json'
        },
        {
            type: 'model-select',
            configKey: 'apiModelId',
            label: 'Model'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new QwenCodeHandler({
        onRetryAttempt: config.onRetryAttempt,
        qwenCodeOauthPath: config.qwenCodeOauthPath,
        apiModelId: config.apiModelId
    })
}
