/**
 * Extension Registry Information
 * Provides version and metadata for the application
 */

import * as path from 'path'
import * as fs from 'fs'

// Read package.json at runtime to avoid path issues after compilation
const getVersion = (): string => {
    try {
        // In production/development, look for package.json relative to the app root
        const packageJsonPath = path.join(__dirname, '../../../../package.json')
        const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'))
        return packageJson.version
    } catch (error) {
        console.warn('Failed to read package.json version:', error)
        return '0.0.0'
    }
}

export const ExtensionRegistryInfo = {
    version: getVersion()
}
