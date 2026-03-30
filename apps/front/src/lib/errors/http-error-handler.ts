import { env } from '@/lib/env/client'

import { AppError } from './app-error'
import { reportError } from './sentry-reporter'

const APP_ENV = env.NEXT_PUBLIC_APP_ENV
const isDev =
  APP_ENV === 'local' ||
  APP_ENV === 'develop' ||
  APP_ENV === 'preview' ||
  APP_ENV === 'staging'

/** User-friendly messages by HTTP status (fallback when i18n not available). */
const STATUS_MESSAGES: Record<number, string> = {
  400: 'Requête invalide. Veuillez vérifier les données envoyées.',
  401: 'Session expirée ou invalide. Veuillez vous reconnecter.',
  403: "Vous n'avez pas les droits nécessaires pour cette action.",
  404: 'Ressource introuvable.',
  408: 'Délai dépassé. Veuillez réessayer.',
  409: 'Conflit : la ressource a peut-être été modifiée.',
  422: 'Données invalides. Veuillez corriger le formulaire.',
  429: 'Trop de requêtes. Veuillez patienter avant de réessayer.',
  500: 'Erreur serveur. Veuillez réessayer plus tard.',
  502: 'Service temporairement indisponible. Réessayez dans un instant.',
  503: 'Service en maintenance. Réessayez plus tard.'
}

/** i18n keys for error namespace (for components that use useT('error')). */
const STATUS_MESSAGE_KEYS: Record<number, string> = {
  400: 'error.http.badRequest',
  401: 'error.http.unauthorized',
  403: 'error.http.forbidden',
  404: 'error.http.notFound',
  408: 'error.http.timeout',
  409: 'error.http.conflict',
  422: 'error.http.unprocessable',
  429: 'error.http.tooManyRequests',
  500: 'error.http.serverError',
  502: 'error.http.badGateway',
  503: 'error.http.unavailable'
}

function getStatusMessage(status: number): string {
  return STATUS_MESSAGES[status] ?? 'Une erreur inattendue est survenue.'
}

function getMessageKey(status: number): string {
  return STATUS_MESSAGE_KEYS[status] ?? 'error.http.unknown'
}

export type HttpErrorInput = {
  status: number
  url?: string
  method?: string
  payload?: unknown
  message?: string
}

/**
 * Builds an AppError from HTTP details, logs in dev, reports to Sentry adapter.
 */
export function handleHttpError(input: HttpErrorInput): AppError {
  const { status, url, method, payload, message: technicalMessage } = input
  const messageKey = getMessageKey(status)
  const payloadMessage =
    payload &&
    typeof payload === 'object' &&
    'message' in payload &&
    typeof (payload as { message: unknown }).message === 'string'
      ? (payload as { message: string }).message
      : null
  const userMessage =
    status >= 400 && status < 500 && payloadMessage
      ? payloadMessage
      : getStatusMessage(status)
  const message = technicalMessage ?? payloadMessage ?? `HTTP ${status}`

  const appError = new AppError(
    message,
    userMessage,
    status,
    messageKey,
    payload
  )

  if (isDev) {
    console.error('[HTTP Error]', {
      status,
      url,
      method,
      messageKey,
      payload
    })
  }

  reportError(appError, {
    status,
    ...(url !== undefined && { url }),
    ...(method !== undefined && { method }),
    messageKey,
    ...(payload !== undefined && { payload })
  })

  return appError
}

/** Returns the user-facing message from any error (AppError or fallback). */
export function getErrorMessage(error: unknown): string {
  if (error instanceof AppError) return error.getDisplayMessage()
  if (error instanceof Error) return error.message
  return 'Une erreur inattendue est survenue.'
}
