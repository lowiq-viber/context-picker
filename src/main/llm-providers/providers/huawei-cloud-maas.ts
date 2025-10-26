import { HuaweiCloudMaaSHandler } from '@core/api/providers/huawei-cloud-maas'
import type { ApiConfiguration } from '@shared/api'
import { ProviderModule } from './types'

export const huaweiCloudMaasProviderModule: ProviderModule = {
    id: 'huawei-cloud-maas',
    name: 'Huawei Cloud MaaS',
    configKeys: ['huaweiCloudMaasApiKey', 'apiModelId', 'huaweiCloudMaasModelInfo'],
    
    createUIFields: (config) => [
        {
            type: 'password',
            configKey: 'huaweiCloudMaasApiKey',
            label: 'Huawei Cloud MaaS API Key',
            placeholder: 'Enter your Huawei Cloud MaaS API key'
        },
        {
            type: 'text',
            configKey: 'apiModelId',
            label: 'Model ID',
            placeholder: 'e.g., Qwen2.5-72B-Instruct'
        }
    ],
    
    createHandler: (config: ApiConfiguration, _context) => new HuaweiCloudMaaSHandler({
        onRetryAttempt: config.onRetryAttempt,
        huaweiCloudMaasApiKey: config.huaweiCloudMaasApiKey,
        huaweiCloudMaasModelId: config.apiModelId,
        huaweiCloudMaasModelInfo: config.huaweiCloudMaasModelInfo
    })
}
