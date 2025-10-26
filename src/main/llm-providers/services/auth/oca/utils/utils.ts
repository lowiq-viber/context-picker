/**
 * OCA Utilities
 */

export async function createOcaHeaders(token: string, taskId: string): Promise<Record<string, string>> {
    return {
        'Authorization': `Bearer ${token}`,
        'opc-request-id': `${taskId}-${Date.now()}`,
        'Content-Type': 'application/json'
    }
}
