'use client'

import type Resources from '@/i18n/@types/resources'
import { useT } from '@/i18n/client'

/**
 * Translation function type that accepts dynamic keys (e.g. error codes, nested paths).
 * Use when keys are built at runtime and strict i18n typing would reject them.
 */
export type TFunctionDynamicKeys = (
  key: string,
  options?: Record<string, unknown>
) => string

/**
 * Returns the translation function for the given namespace, cast to accept dynamic keys.
 * Use when translation keys are built at runtime (e.g. error codes, nested paths like
 * `settings.classes.errors.${code}`).
 *
 * @example
 * const t = useTranslationWithDynamicKeys('common')
 * t(`settings.classes.errors.${errorCode}`)
 */
export function useTranslationWithDynamicKeys<NS extends keyof Resources>(
  namespace: NS
): TFunctionDynamicKeys {
  const tFunction = useT(namespace as NS)
  return tFunction as TFunctionDynamicKeys
}
