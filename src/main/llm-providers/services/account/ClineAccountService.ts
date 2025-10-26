/**
 * contextpicker Account Service Stub
 */

export class contextpickerAccountService {
    private static instance: contextpickerAccountService

    static getInstance(): contextpickerAccountService {
        if (!contextpickerAccountService.instance) {
            contextpickerAccountService.instance = new contextpickerAccountService()
        }
        return contextpickerAccountService.instance
    }

    // Add any methods that might be called
}
