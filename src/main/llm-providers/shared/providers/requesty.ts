/**
 * Requesty Provider Utilities
 */

export function toRequestyServiceStringUrl(baseUrl?: string): string {
    return baseUrl || 'https://api.requesty.ai/v1'
}
