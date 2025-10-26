import { ProviderModule } from './types'
import { anthropicProviderModule } from './anthropic'
import { openaiProviderModule } from './openai'
import { openrouterProviderModule } from './openrouter'
import { bedrockProviderModule } from './bedrock'
import { vertexProviderModule } from './vertex'
import { geminiProviderModule } from './gemini'
import { ollamaProviderModule } from './ollama'
import { openaiNativeProviderModule } from './openai-native'
// import { claudeCodeProviderModule } from './claude-code' // Requires Claude Code CLI
import { togetherProviderModule } from './together'
import { deepseekProviderModule } from './deepseek'
import { qwenProviderModule } from './qwen'
import { qwenCodeProviderModule } from './qwen-code'
import { doubaoProviderModule } from './doubao'
import { mistralProviderModule } from './mistral'
// import { vscodeLmProviderModule } from './vscode-lm' // Requires VS Code API
// import { contextpickerProviderModule } from './contextpicker' // Requires contextpicker account authentication
import { litellmProviderModule } from './litellm'
import { moonshotProviderModule } from './moonshot'
import { nebiusProviderModule } from './nebius'
import { fireworksProviderModule } from './fireworks'
import { asksageProviderModule } from './asksage'
import { xaiProviderModule } from './xai'
import { sambanovaProviderModule } from './sambanova'
// import { cerebrasProviderModule } from './cerebras' // Requires @cerebras/cerebras_cloud_sdk
import { groqProviderModule } from './groq'
import { huggingfaceProviderModule } from './huggingface'
import { huaweiCloudMaasProviderModule } from './huawei-cloud-maas'
import { difyProviderModule } from './dify'
import { basetenProviderModule } from './baseten'
import { vercelAiGatewayProviderModule } from './vercel-ai-gateway'
import { zaiProviderModule } from './zai'
// import { ocaProviderModule } from './oca' // Requires Oracle Code Assist authentication
import { lmstudioProviderModule } from './lmstudio'
import { requestyProviderModule } from './requesty'

// Central registry for all provider modules
export const providerRegistry: Map<string, ProviderModule> = new Map()

// Register all existing provider modules
providerRegistry.set(anthropicProviderModule.id, anthropicProviderModule)
providerRegistry.set(openaiProviderModule.id, openaiProviderModule)
providerRegistry.set(openrouterProviderModule.id, openrouterProviderModule)
providerRegistry.set(bedrockProviderModule.id, bedrockProviderModule)
providerRegistry.set(vertexProviderModule.id, vertexProviderModule)
providerRegistry.set(geminiProviderModule.id, geminiProviderModule)
providerRegistry.set(ollamaProviderModule.id, ollamaProviderModule)
providerRegistry.set(openaiNativeProviderModule.id, openaiNativeProviderModule)

// Register new provider modules (excluding those that require VS Code or special authentication)
// providerRegistry.set(claudeCodeProviderModule.id, claudeCodeProviderModule) // Disabled: Requires Claude Code CLI
providerRegistry.set(togetherProviderModule.id, togetherProviderModule)
providerRegistry.set(deepseekProviderModule.id, deepseekProviderModule)
providerRegistry.set(qwenProviderModule.id, qwenProviderModule)
providerRegistry.set(qwenCodeProviderModule.id, qwenCodeProviderModule)
providerRegistry.set(doubaoProviderModule.id, doubaoProviderModule)
providerRegistry.set(mistralProviderModule.id, mistralProviderModule)
// providerRegistry.set(vscodeLmProviderModule.id, vscodeLmProviderModule) // Disabled: Requires VS Code API
// providerRegistry.set(contextpickerProviderModule.id, contextpickerProviderModule) // Disabled: Requires contextpicker account
providerRegistry.set(litellmProviderModule.id, litellmProviderModule)
providerRegistry.set(moonshotProviderModule.id, moonshotProviderModule)
providerRegistry.set(nebiusProviderModule.id, nebiusProviderModule)
providerRegistry.set(fireworksProviderModule.id, fireworksProviderModule)
providerRegistry.set(asksageProviderModule.id, asksageProviderModule)
providerRegistry.set(xaiProviderModule.id, xaiProviderModule)
providerRegistry.set(sambanovaProviderModule.id, sambanovaProviderModule)
// providerRegistry.set(cerebrasProviderModule.id, cerebrasProviderModule) // Disabled: Requires @cerebras/cerebras_cloud_sdk
providerRegistry.set(groqProviderModule.id, groqProviderModule)
providerRegistry.set(huggingfaceProviderModule.id, huggingfaceProviderModule)
providerRegistry.set(huaweiCloudMaasProviderModule.id, huaweiCloudMaasProviderModule)
providerRegistry.set(difyProviderModule.id, difyProviderModule)
providerRegistry.set(basetenProviderModule.id, basetenProviderModule)
providerRegistry.set(vercelAiGatewayProviderModule.id, vercelAiGatewayProviderModule)
providerRegistry.set(zaiProviderModule.id, zaiProviderModule)
// providerRegistry.set(ocaProviderModule.id, ocaProviderModule) // Disabled: Requires Oracle Code Assist auth
providerRegistry.set(lmstudioProviderModule.id, lmstudioProviderModule)
providerRegistry.set(requestyProviderModule.id, requestyProviderModule)
