/**
 * List of email domains that are considered trusted testers for contextpicker.
 */
const contextpicker_TRUSTED_TESTER_DOMAINS = ["fibilabs.tech"]

/**
 * Checks if the given email belongs to a contextpicker bot user.
 * E.g. Emails ending with @contextpicker.bot
 */
export function iscontextpickerBotUser(email: string): boolean {
	return email.endsWith("@contextpicker.bot")
}

export function iscontextpickerInternalTester(email: string): boolean {
	return iscontextpickerBotUser(email) || contextpicker_TRUSTED_TESTER_DOMAINS.some((d) => email.endsWith(`@${d}`))
}
