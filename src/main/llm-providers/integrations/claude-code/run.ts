/**
 * Claude Code Runner Stub
 * In production, this would run the Claude Code CLI
 */

import type { Anthropic } from "@anthropic-ai/sdk"

interface ClaudeCodeOptions {
    systemPrompt: string
    messages: Anthropic.Messages.MessageParam[]
    path?: string
    modelId: string
    thinkingBudgetTokens?: number
}

export async function* runClaudeCode(options: ClaudeCodeOptions): AsyncGenerator<any> {
    // This is a stub implementation
    // In production, this would spawn the Claude Code CLI process and stream its output
    throw new Error('Claude Code integration is not available in the Electron API tester. Please use the full VS Code extension.')
}
