import { AwsBedrockHandler } from "@core/api/providers/bedrock"
import { ApiConfiguration } from "@shared/api"
import { ProviderModule } from "./types"

/**
 * AWS Bedrock 프로바이더 모듈
 * AWS Bedrock을 통해 Claude 및 기타 모델을 제공하는 프로바이더
 */
export const bedrockProviderModule: ProviderModule = {
	id: "bedrock",
	name: "AWS Bedrock",
	configKeys: [
		"awsRegion",
		"awsAccessKey",
		"awsSecretKey",
		"apiModelId",
		"awsBedrockUsePromptCache",
		"thinkingBudgetTokens",
	],

	createUIFields: (config: ApiConfiguration) => [
		{
			type: "text",
			configKey: "awsRegion",
			label: "AWS Region",
			placeholder: "us-east-1",
		},
		{
			type: "text",
			configKey: "awsAccessKey",
			label: "AWS Access Key ID",
			placeholder: "Enter your AWS Access Key",
		},
		{
			type: "password",
			configKey: "awsSecretKey",
			label: "AWS Secret Access Key",
			placeholder: "Enter your AWS Secret Key",
		},
		{
			type: "model-select",
			configKey: "apiModelId",
			label: "Model",
		},
		{
			type: "checkbox",
			configKey: "awsBedrockUsePromptCache",
			label: "Use Prompt Cache",
		},
		{
			type: "number",
			configKey: "thinkingBudgetTokens",
			label: "Thinking Budget Tokens (Optional)",
			placeholder: "0",
			min: 0,
		},
	],

	createHandler: (config: ApiConfiguration, _context) => {
		// Validate required configuration
		if (!config.awsRegion) {
			throw new Error(
				"AWS Region is required for Bedrock. Please configure it in the settings panel."
			)
		}

		if (!config.awsAccessKey || !config.awsSecretKey) {
			throw new Error(
				"AWS credentials (Access Key and Secret Key) are required for Bedrock. Please configure them in the settings panel."
			)
		}

		if (!config.apiModelId) {
			console.warn(
				"[Bedrock] No model ID specified. The handler may use a default model or fail."
			)
		}

		return new AwsBedrockHandler({
			onRetryAttempt: config.onRetryAttempt,
			awsRegion: config.awsRegion,
			awsAccessKey: config.awsAccessKey,
			awsSecretKey: config.awsSecretKey,
			awsSessionToken: config.awsSessionToken,
			awsAuthentication: config.awsAuthentication,
			awsBedrockApiKey: config.awsBedrockApiKey,
			apiModelId: config.apiModelId,
			awsUseCrossRegionInference: config.awsUseCrossRegionInference,
			awsUseGlobalInference: config.awsUseGlobalInference,
			awsBedrockUsePromptCache: config.awsBedrockUsePromptCache,
			awsUseProfile: config.awsUseProfile,
			awsProfile: config.awsProfile,
			awsBedrockEndpoint: config.awsBedrockEndpoint,
			awsBedrockCustomSelected: config.awsBedrockCustomSelected,
			awsBedrockCustomModelBaseId: config.awsBedrockCustomModelBaseId,
			thinkingBudgetTokens: config.thinkingBudgetTokens,
		})
	},
}
