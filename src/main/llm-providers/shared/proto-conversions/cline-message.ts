import { contextpickerAsk as AppcontextpickerAsk, contextpickerMessage as AppcontextpickerMessage, contextpickerSay as AppcontextpickerSay } from "@shared/ExtensionMessage"

import { contextpickerAsk, contextpickerMessageType, contextpickerSay, contextpickerMessage as ProtocontextpickerMessage } from "@shared/proto/contextpicker/ui"

// Helper function to convert contextpickerAsk string to enum
function convertcontextpickerAskToProtoEnum(ask: AppcontextpickerAsk | undefined): contextpickerAsk | undefined {
	if (!ask) {
		return undefined
	}

	const mapping: Record<AppcontextpickerAsk, contextpickerAsk> = {
		followup: contextpickerAsk.FOLLOWUP,
		plan_mode_respond: contextpickerAsk.PLAN_MODE_RESPOND,
		command: contextpickerAsk.COMMAND,
		command_output: contextpickerAsk.COMMAND_OUTPUT,
		completion_result: contextpickerAsk.COMPLETION_RESULT,
		tool: contextpickerAsk.TOOL,
		api_req_failed: contextpickerAsk.API_REQ_FAILED,
		resume_task: contextpickerAsk.RESUME_TASK,
		resume_completed_task: contextpickerAsk.RESUME_COMPLETED_TASK,
		mistake_limit_reached: contextpickerAsk.MISTAKE_LIMIT_REACHED,
		auto_approval_max_req_reached: contextpickerAsk.AUTO_APPROVAL_MAX_REQ_REACHED,
		browser_action_launch: contextpickerAsk.BROWSER_ACTION_LAUNCH,
		use_mcp_server: contextpickerAsk.USE_MCP_SERVER,
		new_task: contextpickerAsk.NEW_TASK,
		condense: contextpickerAsk.CONDENSE,
		summarize_task: contextpickerAsk.SUMMARIZE_TASK,
		report_bug: contextpickerAsk.REPORT_BUG,
	}

	const result = mapping[ask]
	if (result === undefined) {
		console.warn(`Unknown contextpickerAsk value: ${ask}`)
	}
	return result
}

// Helper function to convert contextpickerAsk enum to string
function convertProtoEnumTocontextpickerAsk(ask: contextpickerAsk): AppcontextpickerAsk | undefined {
	if (ask === contextpickerAsk.UNRECOGNIZED) {
		console.warn("Received UNRECOGNIZED contextpickerAsk enum value")
		return undefined
	}

	const mapping: Record<Exclude<contextpickerAsk, contextpickerAsk.UNRECOGNIZED>, AppcontextpickerAsk> = {
		[contextpickerAsk.FOLLOWUP]: "followup",
		[contextpickerAsk.PLAN_MODE_RESPOND]: "plan_mode_respond",
		[contextpickerAsk.COMMAND]: "command",
		[contextpickerAsk.COMMAND_OUTPUT]: "command_output",
		[contextpickerAsk.COMPLETION_RESULT]: "completion_result",
		[contextpickerAsk.TOOL]: "tool",
		[contextpickerAsk.API_REQ_FAILED]: "api_req_failed",
		[contextpickerAsk.RESUME_TASK]: "resume_task",
		[contextpickerAsk.RESUME_COMPLETED_TASK]: "resume_completed_task",
		[contextpickerAsk.MISTAKE_LIMIT_REACHED]: "mistake_limit_reached",
		[contextpickerAsk.AUTO_APPROVAL_MAX_REQ_REACHED]: "auto_approval_max_req_reached",
		[contextpickerAsk.BROWSER_ACTION_LAUNCH]: "browser_action_launch",
		[contextpickerAsk.USE_MCP_SERVER]: "use_mcp_server",
		[contextpickerAsk.NEW_TASK]: "new_task",
		[contextpickerAsk.CONDENSE]: "condense",
		[contextpickerAsk.SUMMARIZE_TASK]: "summarize_task",
		[contextpickerAsk.REPORT_BUG]: "report_bug",
	}

	return mapping[ask]
}

// Helper function to convert contextpickerSay string to enum
function convertcontextpickerSayToProtoEnum(say: AppcontextpickerSay | undefined): contextpickerSay | undefined {
	if (!say) {
		return undefined
	}

	const mapping: Record<AppcontextpickerSay, contextpickerSay> = {
		task: contextpickerSay.TASK,
		error: contextpickerSay.ERROR,
		api_req_started: contextpickerSay.API_REQ_STARTED,
		api_req_finished: contextpickerSay.API_REQ_FINISHED,
		text: contextpickerSay.TEXT,
		reasoning: contextpickerSay.REASONING,
		completion_result: contextpickerSay.COMPLETION_RESULT_SAY,
		user_feedback: contextpickerSay.USER_FEEDBACK,
		user_feedback_diff: contextpickerSay.USER_FEEDBACK_DIFF,
		api_req_retried: contextpickerSay.API_REQ_RETRIED,
		command: contextpickerSay.COMMAND_SAY,
		command_output: contextpickerSay.COMMAND_OUTPUT_SAY,
		tool: contextpickerSay.TOOL_SAY,
		shell_integration_warning: contextpickerSay.SHELL_INTEGRATION_WARNING,
		shell_integration_warning_with_suggestion: contextpickerSay.SHELL_INTEGRATION_WARNING,
		browser_action_launch: contextpickerSay.BROWSER_ACTION_LAUNCH_SAY,
		browser_action: contextpickerSay.BROWSER_ACTION,
		browser_action_result: contextpickerSay.BROWSER_ACTION_RESULT,
		mcp_server_request_started: contextpickerSay.MCP_SERVER_REQUEST_STARTED,
		mcp_server_response: contextpickerSay.MCP_SERVER_RESPONSE,
		mcp_notification: contextpickerSay.MCP_NOTIFICATION,
		use_mcp_server: contextpickerSay.USE_MCP_SERVER_SAY,
		diff_error: contextpickerSay.DIFF_ERROR,
		deleted_api_reqs: contextpickerSay.DELETED_API_REQS,
		contextpickerignore_error: contextpickerSay.contextpickerIGNORE_ERROR,
		checkpoint_created: contextpickerSay.CHECKPOINT_CREATED,
		load_mcp_documentation: contextpickerSay.LOAD_MCP_DOCUMENTATION,
		info: contextpickerSay.INFO,
		task_progress: contextpickerSay.TASK_PROGRESS,
		error_retry: contextpickerSay.ERROR_RETRY,
	}

	const result = mapping[say]
	if (result === undefined) {
		console.warn(`Unknown contextpickerSay value: ${say}`)
	}
	return result
}

// Helper function to convert contextpickerSay enum to string
function convertProtoEnumTocontextpickerSay(say: contextpickerSay): AppcontextpickerSay | undefined {
	if (say === contextpickerSay.UNRECOGNIZED) {
		console.warn("Received UNRECOGNIZED contextpickerSay enum value")
		return undefined
	}

	const mapping: Record<Exclude<contextpickerSay, contextpickerSay.UNRECOGNIZED>, AppcontextpickerSay> = {
		[contextpickerSay.TASK]: "task",
		[contextpickerSay.ERROR]: "error",
		[contextpickerSay.API_REQ_STARTED]: "api_req_started",
		[contextpickerSay.API_REQ_FINISHED]: "api_req_finished",
		[contextpickerSay.TEXT]: "text",
		[contextpickerSay.REASONING]: "reasoning",
		[contextpickerSay.COMPLETION_RESULT_SAY]: "completion_result",
		[contextpickerSay.USER_FEEDBACK]: "user_feedback",
		[contextpickerSay.USER_FEEDBACK_DIFF]: "user_feedback_diff",
		[contextpickerSay.API_REQ_RETRIED]: "api_req_retried",
		[contextpickerSay.COMMAND_SAY]: "command",
		[contextpickerSay.COMMAND_OUTPUT_SAY]: "command_output",
		[contextpickerSay.TOOL_SAY]: "tool",
		[contextpickerSay.SHELL_INTEGRATION_WARNING]: "shell_integration_warning",
		[contextpickerSay.BROWSER_ACTION_LAUNCH_SAY]: "browser_action_launch",
		[contextpickerSay.BROWSER_ACTION]: "browser_action",
		[contextpickerSay.BROWSER_ACTION_RESULT]: "browser_action_result",
		[contextpickerSay.MCP_SERVER_REQUEST_STARTED]: "mcp_server_request_started",
		[contextpickerSay.MCP_SERVER_RESPONSE]: "mcp_server_response",
		[contextpickerSay.MCP_NOTIFICATION]: "mcp_notification",
		[contextpickerSay.USE_MCP_SERVER_SAY]: "use_mcp_server",
		[contextpickerSay.DIFF_ERROR]: "diff_error",
		[contextpickerSay.DELETED_API_REQS]: "deleted_api_reqs",
		[contextpickerSay.contextpickerIGNORE_ERROR]: "contextpickerignore_error",
		[contextpickerSay.CHECKPOINT_CREATED]: "checkpoint_created",
		[contextpickerSay.LOAD_MCP_DOCUMENTATION]: "load_mcp_documentation",
		[contextpickerSay.INFO]: "info",
		[contextpickerSay.TASK_PROGRESS]: "task_progress",
		[contextpickerSay.ERROR_RETRY]: "error_retry",
	}

	return mapping[say]
}

/**
 * Convert application contextpickerMessage to proto contextpickerMessage
 */
export function convertcontextpickerMessageToProto(message: AppcontextpickerMessage): ProtocontextpickerMessage {
	// For sending messages, we need to provide values for required proto fields
	const askEnum = message.ask ? convertcontextpickerAskToProtoEnum(message.ask) : undefined
	const sayEnum = message.say ? convertcontextpickerSayToProtoEnum(message.say) : undefined

	// Determine appropriate enum values based on message type
	let finalAskEnum: contextpickerAsk = contextpickerAsk.FOLLOWUP // Proto default
	let finalSayEnum: contextpickerSay = contextpickerSay.TEXT // Proto default

	if (message.type === "ask") {
		finalAskEnum = askEnum ?? contextpickerAsk.FOLLOWUP // Use FOLLOWUP as default for ask messages
	} else if (message.type === "say") {
		finalSayEnum = sayEnum ?? contextpickerSay.TEXT // Use TEXT as default for say messages
	}

	const protoMessage: ProtocontextpickerMessage = {
		ts: message.ts,
		type: message.type === "ask" ? contextpickerMessageType.ASK : contextpickerMessageType.SAY,
		ask: finalAskEnum,
		say: finalSayEnum,
		text: message.text ?? "",
		reasoning: message.reasoning ?? "",
		images: message.images ?? [],
		files: message.files ?? [],
		partial: message.partial ?? false,
		lastCheckpointHash: message.lastCheckpointHash ?? "",
		isCheckpointCheckedOut: message.isCheckpointCheckedOut ?? false,
		isOperationOutsideWorkspace: message.isOperationOutsideWorkspace ?? false,
		conversationHistoryIndex: message.conversationHistoryIndex ?? 0,
		conversationHistoryDeletedRange: message.conversationHistoryDeletedRange
			? {
					startIndex: message.conversationHistoryDeletedRange[0],
					endIndex: message.conversationHistoryDeletedRange[1],
				}
			: undefined,
		// Additional optional fields for specific ask/say types
		sayTool: undefined,
		sayBrowserAction: undefined,
		browserActionResult: undefined,
		askUseMcpServer: undefined,
		planModeResponse: undefined,
		askQuestion: undefined,
		askNewTask: undefined,
		apiReqInfo: undefined,
	}

	return protoMessage
}

/**
 * Convert proto contextpickerMessage to application contextpickerMessage
 */
export function convertProtoTocontextpickerMessage(protoMessage: ProtocontextpickerMessage): AppcontextpickerMessage {
	const message: AppcontextpickerMessage = {
		ts: protoMessage.ts,
		type: protoMessage.type === contextpickerMessageType.ASK ? "ask" : "say",
	}

	// Convert ask enum to string
	if (protoMessage.type === contextpickerMessageType.ASK) {
		const ask = convertProtoEnumTocontextpickerAsk(protoMessage.ask)
		if (ask !== undefined) {
			message.ask = ask
		}
	}

	// Convert say enum to string
	if (protoMessage.type === contextpickerMessageType.SAY) {
		const say = convertProtoEnumTocontextpickerSay(protoMessage.say)
		if (say !== undefined) {
			message.say = say
		}
	}

	// Convert other fields - preserve empty strings as they may be intentional
	if (protoMessage.text !== "") {
		message.text = protoMessage.text
	}
	if (protoMessage.reasoning !== "") {
		message.reasoning = protoMessage.reasoning
	}
	if (protoMessage.images.length > 0) {
		message.images = protoMessage.images
	}
	if (protoMessage.files.length > 0) {
		message.files = protoMessage.files
	}
	if (protoMessage.partial) {
		message.partial = protoMessage.partial
	}
	if (protoMessage.lastCheckpointHash !== "") {
		message.lastCheckpointHash = protoMessage.lastCheckpointHash
	}
	if (protoMessage.isCheckpointCheckedOut) {
		message.isCheckpointCheckedOut = protoMessage.isCheckpointCheckedOut
	}
	if (protoMessage.isOperationOutsideWorkspace) {
		message.isOperationOutsideWorkspace = protoMessage.isOperationOutsideWorkspace
	}
	if (protoMessage.conversationHistoryIndex !== 0) {
		message.conversationHistoryIndex = protoMessage.conversationHistoryIndex
	}

	// Convert conversationHistoryDeletedRange from object to tuple
	if (protoMessage.conversationHistoryDeletedRange) {
		message.conversationHistoryDeletedRange = [
			protoMessage.conversationHistoryDeletedRange.startIndex,
			protoMessage.conversationHistoryDeletedRange.endIndex,
		]
	}

	return message
}
