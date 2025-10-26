/**
 * Logger Service Stub
 * Provides logging functionality
 */

export class Logger {
    static log(...args: any[]): void {
        console.log('[Logger]', ...args)
    }

    static error(...args: any[]): void {
        console.error('[Logger]', ...args)
    }

    static warn(...args: any[]): void {
        console.warn('[Logger]', ...args)
    }

    static info(...args: any[]): void {
        console.info('[Logger]', ...args)
    }

    static debug(...args: any[]): void {
        console.debug('[Logger]', ...args)
    }
}
