/**
 * Sentry-compatible reporter: no-op by default, replace with Sentry when ready.
 *
 * Future integration (e.g. in app layout or _app):
 *   import * as Sentry from '@sentry/nextjs'
 *   import { setReportError } from '@/lib/errors'
 *   setReportError((err, ctx) => {
 *     Sentry.captureException(err, {
 *       extra: { status: ctx?.status, url: ctx?.url, method: ctx?.method, payload: ctx?.payload },
 *       tags: { messageKey: ctx?.messageKey }
 *     })
 *   })
 */

export type ErrorContext = {
  status?: number
  url?: string
  method?: string
  messageKey?: string
  payload?: unknown
}

let reportErrorImpl: (error: unknown, context?: ErrorContext) => void = () => {
  // no-op until Sentry is configured
}

export function setReportError(
  fn: (error: unknown, context?: ErrorContext) => void
): void {
  reportErrorImpl = fn
}

export function reportError(error: unknown, context?: ErrorContext): void {
  reportErrorImpl(error, context)
}
