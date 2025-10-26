import * as path from "path"
import * as os from "os"
import { clipboard } from "electron"

/**
 * HostProvider shim for Electron environment
 * Supplies minimal workspace/window helpers used by the provider utilities.
 */
export class HostProvider {
	private static instance: HostProvider

	public readonly globalStorageFsPath: string

	static workspace = {
		async getWorkspacePaths(_: any): Promise<{ paths: string[] }> {
			return { paths: [process.cwd()] }
		},
	}

	static window = {
		async getActiveEditor(_: any): Promise<{ filePath: string | null }> {
			return { filePath: null }
		},

		async showMessage(_: any): Promise<{ selectedOption: string | null }> {
			return { selectedOption: null }
		},
	}

	static env = {
		async clipboardWriteText(payload: { value: string }): Promise<void> {
			clipboard.writeText(payload.value)
		},
		async clipboardReadText(_: any): Promise<{ value: string }> {
			return { value: clipboard.readText() }
		},
	}

	private constructor() {
		const appDataPath =
			process.env.APPDATA ||
			(process.platform === "darwin"
				? path.join(os.homedir(), "Library", "Application Support")
				: path.join(os.homedir(), ".local", "share"))

		this.globalStorageFsPath = path.join(appDataPath, "contextpicker")
	}

	public static get(): HostProvider {
		if (!HostProvider.instance) {
			HostProvider.instance = new HostProvider()
		}
		return HostProvider.instance
	}
}
