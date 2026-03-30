function sanitizeEnvUrl(value?: string): string | null {
  const raw = value?.trim().replace(/^['"]|['"]$/g, '')
  if (!raw) return null
  const candidates = [raw, `https://${raw}`]
  for (const candidate of candidates) {
    try {
      const origin = new URL(candidate).origin.replace(/\/+$/, '')
      return origin
    } catch {
      // try next candidate
    }
  }
  return null
}

export function resolveApiBaseUrl(): string | null {
  return sanitizeEnvUrl(process.env.NEXT_PUBLIC_API_URL)
}

export function buildApiPath(path: string): string {
  const normalized = path.replace(/^\/+/, '')
  return `/api/${normalized}`
}

export function buildAbsoluteApiUrl(path: string): string | null {
  const base = resolveApiBaseUrl()
  if (!base) return null
  const normalized = path.replace(/^\/+/, '')
  return `${base}/api/${normalized}`
}
