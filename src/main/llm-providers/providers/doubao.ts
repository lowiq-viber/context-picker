import { DoubaoHandler } from '@core/api/providers/doubao'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const doubaoProviderModule: ProviderModule = {
    id: 'doubao',
    name: 'Doubao (ByteDance)',
    configKeys: ['doubaoApiKey', 'apiModelId'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'doubaoApiKey',
            label: 'Doubao API Key',
            placeholder: 'Enter your Doubao API key'
        },
        {
            type: 'model-select',
            configKey: 'apiModelId',
            label: 'Model'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new DoubaoHandler({
        onRetryAttempt: config.onRetryAttempt,
        doubaoApiKey: config.doubaoApiKey,
        apiModelId: config.apiModelId
    })
}
