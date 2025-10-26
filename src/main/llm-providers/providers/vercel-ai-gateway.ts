import { VercelAIGatewayHandler } from '@core/api/providers/vercel-ai-gateway'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const vercelAiGatewayProviderModule: ProviderModule = {
    id: 'vercel-ai-gateway',
    name: 'Vercel AI Gateway',
    configKeys: ['vercelAiGatewayApiKey', 'apiModelId', 'vercelAiGatewayModelInfo'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'vercelAiGatewayApiKey',
            label: 'Vercel AI Gateway API Key',
            placeholder: 'Enter your Vercel AI Gateway API key'
        },
        {
            type: 'text',
            configKey: 'apiModelId',
            label: 'Model ID',
            placeholder: 'e.g., anthropic/claude-sonnet-4.5'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new VercelAIGatewayHandler({
        onRetryAttempt: config.onRetryAttempt,
        vercelAiGatewayApiKey: config.vercelAiGatewayApiKey,
        vercelAiGatewayModelId: config.apiModelId,
        vercelAiGatewayModelInfo: config.vercelAiGatewayModelInfo
    })
}
