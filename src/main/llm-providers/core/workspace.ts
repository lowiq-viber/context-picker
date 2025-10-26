import * as path from "path"

type ResolveResult = string | { absolutePath: string }

type Resolver = {
	resolveWorkspacePath: (cwd: string, relPath: string, _source: string) => ResolveResult
	getBasename: (targetPath: string, _source: string) => string
}

export const workspaceResolver: Resolver = {
	resolveWorkspacePath(cwd, relPath) {
		return path.resolve(cwd, relPath)
	},
	getBasename(targetPath) {
		return path.basename(targetPath)
	},
}
