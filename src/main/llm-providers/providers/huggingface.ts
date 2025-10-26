import { HuggingFaceHandler } from '@core/api/providers/huggingface'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const huggingfaceProviderModule: ProviderModule = {
    id: 'huggingface',
    name: 'Hugging Face',
    configKeys: ['huggingFaceApiKey', 'apiModelId', 'huggingFaceModelInfo'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'huggingFaceApiKey',
            label: 'Hugging Face API Key',
            placeholder: 'Enter your Hugging Face API key'
        },
        {
            type: 'text',
            configKey: 'apiModelId',
            label: 'Model ID',
            placeholder: 'e.g., meta-llama/Llama-3-70b-chat-hf'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new HuggingFaceHandler({
        onRetryAttempt: config.onRetryAttempt,
        huggingFaceApiKey: config.huggingFaceApiKey,
        huggingFaceModelId: config.apiModelId,
        huggingFaceModelInfo: config.huggingFaceModelInfo
    })
}
