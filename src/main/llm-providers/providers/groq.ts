import { GroqHandler } from '@core/api/providers/groq'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const groqProviderModule: ProviderModule = {
    id: 'groq',
    name: 'Groq',
    configKeys: ['groqApiKey', 'apiModelId'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'groqApiKey',
            label: 'Groq API Key',
            placeholder: 'Enter your Groq API key'
        },
        {
            type: 'model-select',
            configKey: 'apiModelId',
            label: 'Model'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => {
        // Validate required configuration
        if (!config.groqApiKey) {
            throw new Error(
                'Groq API key is required. Please configure it in the settings panel.'
            )
        }

        if (!config.apiModelId) {
            console.warn(
                '[Groq] No model ID specified. The handler may use a default model or fail.'
            )
        }

        return new GroqHandler({
            onRetryAttempt: config.onRetryAttempt,
            groqApiKey: config.groqApiKey,
            groqModelId: config.apiModelId,
            groqModelInfo: config.groqModelInfo,
            apiModelId: config.apiModelId
        })
    }
}
