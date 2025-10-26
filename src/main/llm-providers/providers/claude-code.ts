import { ClaudeCodeHandler } from '@core/api/providers/claude-code'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const claudeCodeProviderModule: ProviderModule = {
    id: 'claude-code',
    name: 'Claude Code',
    configKeys: ['claudeCodePath', 'apiModelId', 'thinkingBudgetTokens'],
    
    createUIFields: (config) => [
        {
            type: 'text',
            configKey: 'claudeCodePath',
            label: 'Claude Code Path (Optional)',
            placeholder: 'Path to Claude Code executable'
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
            min: 0,
            max: 100000
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new ClaudeCodeHandler({
        onRetryAttempt: config.onRetryAttempt,
        claudeCodePath: config.claudeCodePath,
        apiModelId: config.apiModelId,
        thinkingBudgetTokens: config.thinkingBudgetTokens
    })
}
