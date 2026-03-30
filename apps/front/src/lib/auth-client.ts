import { createAuthClient } from 'better-auth/react'
import { inferAdditionalFields } from 'better-auth/client/plugins'
import { getBearerToken, setBearerToken } from './auth-bearer-token'

function sanitizeAbsoluteUrl(value?: string): string | null {
  if (!value) return null
  const trimmed = value.trim().replace(/^['"]|['"]$/g, '')
  if (!trimmed) return null
  try {
    return new URL(trimmed).origin
  } catch {
    try {
      return new URL(`https://${trimmed}`).origin
    } catch {
      return null
    }
  }
}

const envApiBaseUrl = sanitizeAbsoluteUrl(process.env.NEXT_PUBLIC_API_URL)
const resolvedBaseURL =
  envApiBaseUrl ??
  (typeof window !== 'undefined'
    ? window.location.origin
    : 'http://127.0.0.1:3009')

export const authClient = createAuthClient({
  baseURL: resolvedBaseURL,
  fetchOptions: {
    onSuccess: (ctx) => {
      const authToken = ctx.response.headers.get('set-auth-token')
      if (authToken) setBearerToken(authToken)
    },
    auth: {
      type: 'Bearer',
      token: () => getBearerToken()
    }
  },
  plugins: [
    inferAdditionalFields({
      user: {
        firstname: {
          type: 'string',
          required: true
        }
      }
    })
  ]
})

export const { signIn, signUp, signOut, useSession } = authClient
