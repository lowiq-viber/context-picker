/**
 * Auth Service Stub
 */

export class AuthService {
    private static instance: AuthService

    static getInstance(): AuthService {
        if (!AuthService.instance) {
            AuthService.instance = new AuthService()
        }
        return AuthService.instance
    }

    async getAuthToken(): Promise<string | null> {
        // In production, this would return an actual auth token
        throw new Error('Authentication not configured in Electron API tester')
    }
}
