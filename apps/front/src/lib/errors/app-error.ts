/**
 * Normalized app error for API/HTTP failures.
 * - message: technical (for logs / Sentry)
 * - userMessage: safe text to show in UI (default French)
 * - messageKey: i18n key for error namespace (e.g. "error.http.badRequest")
 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly userMessage: string,
    public readonly status: number,
    public readonly messageKey: string,
    public readonly payload?: unknown
  ) {
    super(message)
    this.name = 'AppError'
    Object.setPrototypeOf(this, AppError.prototype)
  }

  /** Message to display in UI: use this in catch blocks. */
  getDisplayMessage(): string {
    return this.userMessage
  }
}
