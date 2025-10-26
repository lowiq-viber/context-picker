/**
 * TypeScript equivalent of the Go common.RetryOperation utility
 * Performs an operation with retry logic and timeout handling
 */
export async function retryOperation<T>(
	maxRetries: number,
	timeoutPerAttempt: number,
	operation: () => Promise<T>,
	abortSignal?: AbortSignal
): Promise<T> {
	let lastError: Error | undefined

	for (let attempt = 1; attempt <= maxRetries; attempt++) {
		// Check if operation was cancelled
		if (abortSignal?.aborted) {
			throw new Error("Operation cancelled")
		}

		let timeoutId: NodeJS.Timeout | undefined

		try {
			// Create a timeout promise with cleanup
			const timeoutPromise = new Promise<never>((_, reject) => {
				timeoutId = setTimeout(() => reject(new Error("Operation timeout")), timeoutPerAttempt)
			})

			// Race the operation against timeout
			const result = await Promise.race([operation(), timeoutPromise])

			// Clear timeout on success
			if (timeoutId !== undefined) {
				clearTimeout(timeoutId)
			}

			return result // Success - return result
		} catch (error) {
			// Clear timeout on error
			if (timeoutId !== undefined) {
				clearTimeout(timeoutId)
			}

			lastError = error instanceof Error ? error : new Error(String(error))

			// If cancelled, throw immediately
			if (abortSignal?.aborted) {
				throw new Error("Operation cancelled")
			}

			if (attempt < maxRetries) {
				// Brief delay before retry with cancellation support
				try {
					await new Promise<void>((resolve, reject) => {
						const delayTimeoutId = setTimeout(resolve, 500)

						if (abortSignal) {
							const abortHandler = () => {
								clearTimeout(delayTimeoutId)
								reject(new Error("Operation cancelled"))
							}
							abortSignal.addEventListener("abort", abortHandler, { once: true })
						}
					})
				} catch (delayError) {
					// Delay was cancelled
					throw new Error("Operation cancelled")
				}
			}
		}
	}

	throw new Error(`Operation failed after ${maxRetries} attempts: ${lastError?.message}`)
}
