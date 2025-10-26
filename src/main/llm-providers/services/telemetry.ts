/**
 * Telemetry Service Stub
 * Provides a no-op telemetry service for the Electron API tester
 * In the full VS Code extension, this would send telemetry data
 */

export const telemetryService = {
    /**
     * Capture Gemini API performance metrics
     * @param ulid - Unique identifier for the request
     * @param modelId - Model identifier
     * @param metrics - Performance metrics
     */
    captureGeminiApiPerformance(ulid: string, modelId: string, metrics: any): void {
        // No-op in Electron API tester
        // In production, this would send telemetry data
    }
}
