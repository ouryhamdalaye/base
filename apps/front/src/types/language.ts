/**
 * Supported locale codes for the application.
 */
export const languages = ['fr', 'ar', 'en'] as const

export type Languages = (typeof languages)[number]

export const defaultLanguage: Languages = 'fr'
