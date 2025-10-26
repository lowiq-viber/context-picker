import fs from "fs/promises"
import * as path from "path"
import { HostProvider } from "@/hosts/host-provider"
function getStorageRoot(...segments: string[]): string {
	return path.resolve(HostProvider.get().globalStorageFsPath, ...segments)
}

async function ensureDirectory(...segments: string[]): Promise<string> {
	const target = getStorageRoot(...segments)
	await fs.mkdir(target, { recursive: true })
	return target
}

const TASK_SETTINGS_FILE = "task_settings.json"

export async function readTaskSettingsFromStorage(taskId: string): Promise<Record<string, any> | undefined> {
	try {
		const dir = await ensureDirectory("tasks", taskId)
		const settingsPath = path.join(dir, TASK_SETTINGS_FILE)
		const content = await fs.readFile(settingsPath, "utf8")
		return JSON.parse(content)
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") {
			return undefined
		}
		console.error("Failed to read task settings from disk:", error)
		return undefined
	}
}

export async function writeTaskSettingsToStorage(taskId: string, data: Record<string, any>): Promise<void> {
	try {
		const dir = await ensureDirectory("tasks", taskId)
		const settingsPath = path.join(dir, TASK_SETTINGS_FILE)
		await fs.writeFile(settingsPath, JSON.stringify(data, null, 2), "utf8")
	} catch (error) {
		console.error("Failed to persist task settings to disk:", error)
	}
}

const REMOTE_CONFIG_DIR = "remote-config"

export async function readRemoteConfigFromCache(orgId: string): Promise<any | undefined> {
	try {
		const dir = await ensureDirectory(REMOTE_CONFIG_DIR)
		const filePath = path.join(dir, `${orgId}.json`)
		const raw = await fs.readFile(filePath, "utf8")
		return JSON.parse(raw)
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
			console.error("Failed to read remote config cache:", error)
		}
		return undefined
	}
}

export async function writeRemoteConfigToCache(orgId: string, data: unknown): Promise<void> {
	try {
		const dir = await ensureDirectory(REMOTE_CONFIG_DIR)
		const filePath = path.join(dir, `${orgId}.json`)
		await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8")
	} catch (error) {
		console.error("Failed to write remote config cache:", error)
	}
}

export async function deleteRemoteConfigFromCache(orgId: string): Promise<void> {
	try {
		const dir = await ensureDirectory(REMOTE_CONFIG_DIR)
		const filePath = path.join(dir, `${orgId}.json`)
		await fs.unlink(filePath)
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
			console.error("Failed to delete remote config cache:", error)
		}
	}
}
