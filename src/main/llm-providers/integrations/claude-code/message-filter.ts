/**
 * Claude Code Message Filter
 * Filters messages for Claude Code compatibility
 */

import type { Anthropic } from "@anthropic-ai/sdk"

export function filterMessagesForClaudeCode(messages: Anthropic.Messages.MessageParam[]): Anthropic.Messages.MessageParam[] {
    // Filter out image blocks since Claude Code doesn't support them
    return messages.map(message => {
        if (Array.isArray(message.content)) {
            return {
                ...message,
                content: message.content.filter(block => block.type !== 'image')
            }
        }
        return message
    })
}
