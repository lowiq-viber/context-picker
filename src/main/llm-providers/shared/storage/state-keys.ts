import { AutoApprovalSettings } from "@shared/AutoApprovalSettings"
import { ApiProvider, ModelInfo, type OcaModelInfo } from "@shared/api"
import { BrowserSettings } from "@shared/BrowserSettings"
import { contextpickerRulesToggles } from "@shared/contextpicker-rules"
import { DictationSettings } from "@shared/DictationSettings"
import { FocusChainSettings } from "@shared/FocusChainSettings"
import { HistoryItem } from "@shared/HistoryItem"
import { McpDisplayMode } from "@shared/McpDisplayMode"
import { WorkspaceRoot } from "@shared/multi-root/types"
import { Mode, OpenaiReasoningEffort } from "@shared/storage/types"
import { TelemetrySetting } from "@shared/TelemetrySetting"
import { UserInfo } from "@shared/UserInfo"

// Local type definition to replace VSCode's LanguageModelChatSelector
// This maintains compatibility with existing code while removing VSCode dependency
export interface LanguageModelChatSelector {
	vendor?: string
	family?: string
	version?: string
	id?: string
}

export type SecretKey = keyof Secrets

export type GlobalStateKey = keyof GlobalState

export type LocalStateKey = keyof LocalState

export type SettingsKey = keyof Settings

export type GlobalStateAndSettingsKey = keyof (GlobalState & Settings)

export type GlobalStateAndSettings = GlobalState & Settings

export interface GlobalState {
	lastShownAnnouncementId: string | undefined
	taskHistory: HistoryItem[]
	userInfo: UserInfo | undefined
	favoritedModelIds: string[]
	mcpMarketplaceEnabled: boolean
	mcpResponsesCollapsed: boolean
	terminalReuseEnabled: boolean
	vscodeTerminalExecutionMode: "vscodeTerminal" | "backgroundExec"
	isNewUser: boolean
	welcomeViewCompleted: boolean | undefined
	mcpDisplayMode: McpDisplayMode
	// Multi-root workspace support
	workspaceRoots: WorkspaceRoot[] | undefined
	primaryRootIndex: number
	multiRootEnabled: boolean
	hooksEnabled: boolean
	lastDismissedInfoBannerVersion: number
	lastDismissedModelBannerVersion: number
	lastDismissedCliBannerVersion: number
}

export interface Settings {
	awsRegion: string | undefined
	awsUseCrossRegionInference: boolean | undefined
	awsUseGlobalInference: boolean | undefined
	awsBedrockUsePromptCache: boolean | undefined
	awsBedrockEndpoint: string | undefined
	awsProfile: string | undefined
	awsAuthentication: string | undefined
	awsUseProfile: boolean | undefined
	vertexProjectId: string | undefined
	vertexRegion: string | undefined
	requestyBaseUrl: string | undefined
	openAiBaseUrl: string | undefined
	openAiHeaders: Record<string, string>
	ollamaBaseUrl: string | undefined
	ollamaApiOptionsCtxNum: string | undefined
	lmStudioBaseUrl: string | undefined
	lmStudioMaxTokens: string | undefined
	anthropicBaseUrl: string | undefined
	geminiBaseUrl: string | undefined
	azureApiVersion: string | undefined
	openRouterProviderSorting: string | undefined
	autoApprovalSettings: AutoApprovalSettings
	globalcontextpickerRulesToggles: contextpickerRulesToggles
	globalWorkflowToggles: contextpickerRulesToggles
	browserSettings: BrowserSettings
	liteLlmBaseUrl: string | undefined
	liteLlmUsePromptCache: boolean | undefined
	fireworksModelMaxCompletionTokens: number | undefined
	fireworksModelMaxTokens: number | undefined
	qwenApiLine: string | undefined
	moonshotApiLine: string | undefined
	zaiApiLine: string | undefined
	telemetrySetting: TelemetrySetting
	asksageApiUrl: string | undefined
	planActSeparateModelsSetting: boolean
	enableCheckpointsSetting: boolean
	requestTimeoutMs: number | undefined
	syncRequestDelayMs: number | undefined
	shellIntegrationTimeout: number
	defaultTerminalProfile: string
	terminalOutputLineLimit: number
	maxConsecutiveMistakes: number
	subagentTerminalOutputLineLimit: number
	sapAiCoreTokenUrl: string | undefined
	sapAiCoreBaseUrl: string | undefined
	sapAiResourceGroup: string | undefined
	sapAiCoreUseOrchestrationMode: boolean | undefined
	claudeCodePath: string | undefined
	qwenCodeOauthPath: string | undefined
	strictPlanModeEnabled: boolean
	yoloModeToggled: boolean
	useAutoCondense: boolean
	preferredLanguage: string
	openaiReasoningEffort: OpenaiReasoningEffort
	mode: Mode
	dictationSettings: DictationSettings
	focusChainSettings: FocusChainSettings
	customPrompt: "compact" | undefined
	difyBaseUrl: string | undefined
	autoCondenseThreshold: number | undefined // number from 0 to 1
	ocaBaseUrl: string | undefined
	ocaMode: string | undefined
	hooksEnabled: boolean
	subagentsEnabled: boolean

	// Unified configuration keys (new API)
	apiProvider: ApiProvider | undefined
	apiModelId: string | undefined
	syncApiModel: string | undefined
	maxTokens: number | undefined
	thinkingBudgetTokens: number | undefined
	reasoningEffort: string | undefined
	// Chat model specific settings
	chatMaxTokens: number | undefined
	chatThinkingBudgetTokens: number | undefined
	chatReasoningEffort: string | undefined
	// Sync model specific settings
	syncMaxTokens: number | undefined
	syncThinkingBudgetTokens: number | undefined
	syncReasoningEffort: string | undefined
	vsCodeLmModelSelector: LanguageModelChatSelector | undefined
	awsBedrockCustomSelected: boolean | undefined
	awsBedrockCustomModelBaseId: string | undefined
	sapAiCoreDeploymentId: string | undefined
	openRouterModelInfo: ModelInfo | undefined
	openAiModelInfo: ModelInfo | undefined
	liteLlmModelInfo: ModelInfo | undefined
	requestyModelInfo: ModelInfo | undefined
	groqModelInfo: ModelInfo | undefined
	basetenModelInfo: ModelInfo | undefined
	huggingFaceModelInfo: ModelInfo | undefined
	huaweiCloudMaasModelInfo: ModelInfo | undefined
	vercelAiGatewayModelInfo: ModelInfo | undefined
	ocaModelInfo: OcaModelInfo | undefined

	// OpenTelemetry configuration
	openTelemetryEnabled: boolean
	openTelemetryMetricsExporter: string | undefined
	openTelemetryLogsExporter: string | undefined
	openTelemetryOtlpProtocol: string
	openTelemetryOtlpEndpoint: string
	openTelemetryOtlpMetricsProtocol: string | undefined
	openTelemetryOtlpMetricsEndpoint: string | undefined
	openTelemetryOtlpLogsProtocol: string | undefined
	openTelemetryOtlpLogsEndpoint: string | undefined
	openTelemetryMetricExportInterval: number
	openTelemetryOtlpInsecure: boolean
	openTelemetryLogBatchSize: number
	openTelemetryLogBatchTimeout: number
	openTelemetryLogMaxQueueSize: number
}

export interface Secrets {
	apiKey: string | undefined
	contextpickerAccountId: string | undefined
	"contextpicker:contextpickerAccountId": string | undefined // Auth_Provider:AccountId
	openRouterApiKey: string | undefined
	awsAccessKey: string | undefined
	awsSecretKey: string | undefined
	awsSessionToken: string | undefined
	awsBedrockApiKey: string | undefined
	openAiApiKey: string | undefined
	geminiApiKey: string | undefined
	openAiNativeApiKey: string | undefined
	ollamaApiKey: string | undefined
	deepSeekApiKey: string | undefined
	requestyApiKey: string | undefined
	togetherApiKey: string | undefined
	fireworksApiKey: string | undefined
	qwenApiKey: string | undefined
	doubaoApiKey: string | undefined
	mistralApiKey: string | undefined
	liteLlmApiKey: string | undefined
	authNonce: string | undefined
	asksageApiKey: string | undefined
	xaiApiKey: string | undefined
	moonshotApiKey: string | undefined
	zaiApiKey: string | undefined
	huggingFaceApiKey: string | undefined
	nebiusApiKey: string | undefined
	sambanovaApiKey: string | undefined
	cerebrasApiKey: string | undefined
	sapAiCoreClientId: string | undefined
	sapAiCoreClientSecret: string | undefined
	groqApiKey: string | undefined
	huaweiCloudMaasApiKey: string | undefined
	basetenApiKey: string | undefined
	vercelAiGatewayApiKey: string | undefined
	difyApiKey: string | undefined
	ocaApiKey: string | undefined
	ocaRefreshToken: string | undefined
}

export interface LocalState {
	localcontextpickerRulesToggles: contextpickerRulesToggles
	localCursorRulesToggles: contextpickerRulesToggles
	localWindsurfRulesToggles: contextpickerRulesToggles
	workflowToggles: contextpickerRulesToggles
}
