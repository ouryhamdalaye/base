const TOKEN_KEY = 'better_auth_bearer_token'

function hasWindow(): boolean {
  return typeof window !== 'undefined'
}

export function getBearerToken(): string {
  if (!hasWindow()) return ''
  return window.localStorage.getItem(TOKEN_KEY) ?? ''
}

export function setBearerToken(token: string): void {
  if (!hasWindow()) return
  const trimmed = token.trim()
  if (!trimmed) return
  window.localStorage.setItem(TOKEN_KEY, trimmed)
}

export function clearBearerToken(): void {
  if (!hasWindow()) return
  window.localStorage.removeItem(TOKEN_KEY)
}
