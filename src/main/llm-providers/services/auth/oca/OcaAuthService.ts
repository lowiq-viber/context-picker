/**
 * OCA Auth Service Stub
 * Provides authentication for Oracle Code Assist
 */

export class OcaAuthService {
    private static instance: OcaAuthService

    static getInstance(): OcaAuthService {
        if (!OcaAuthService.instance) {
            OcaAuthService.instance = new OcaAuthService()
        }
        return OcaAuthService.instance
    }

    async getAuthToken(): Promise<string | null> {
        // In production, this would return an actual auth token
        // For the Electron API tester, return null or throw an error
        throw new Error('OCA authentication not configured in Electron API tester')
    }
}
