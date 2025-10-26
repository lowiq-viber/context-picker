import type {
  EndChatToolCallRequest,
  ToolCallRequest,
  QuestionToolCallRequest,
} from '../../shared/types';

/**
 * Format the message shown to the user when the agent needs additional input.
 */
export function formatQuestionToolMessage(request: QuestionToolCallRequest): string {
  const lines = [`❓ ${request.question.trim()}`];
  if (request.clarificationContext && request.clarificationContext.trim()) {
    lines.push(`Context: ${request.clarificationContext.trim()}`);
  }
  lines.push('Please provide the requested information so I can continue.');
  return lines.join('\n');
}

/**
 * Provide a human-readable description of a tool call for logging/UI purposes.
 */
export function describeToolCall(toolRequest?: ToolCallRequest | null): string {
  if (!toolRequest) {
    return 'no tool requested';
  }

  switch (toolRequest.tool) {
    case 'file_deep_analysis':
      return `file_deep_analysis (task: ${toolRequest.task}, files: ${toolRequest.files.join(', ')})`;
    case 'question':
      return `question (“${toolRequest.question}”)`;
    case 'end_chat':
      return `end_chat (${summarizeEndChatIntent(toolRequest)})`;
    default:
      return 'unknown tool';
  }
}

/**
 * Summarize the outcome encoded in an end_chat tool request.
 */
export function summarizeEndChatIntent(request: EndChatToolCallRequest): string {
  const parts: string[] = [];
  if (request.filesToAdd?.length) {
    parts.push(`+${request.filesToAdd.length} files`);
  }
  if (request.filesToRemove?.length) {
    parts.push(`-${request.filesToRemove.length} files`);
  }
  return parts.join(', ') || 'no changes';
}
