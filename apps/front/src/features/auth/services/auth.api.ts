import type { LoginPayload, PasswordPayload, SignUpPayload } from '../types'
import { authClient } from '@/lib/auth-client'
import { clearBearerToken } from '@/lib/auth-bearer-token'

function authDebugContext() {
  return {
    apiBaseUrl: process.env.NEXT_PUBLIC_API_URL ?? null,
    location:
      typeof window !== 'undefined' ? window.location.origin : 'server-runtime'
  }
}

function toErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  if (typeof err === 'string') return err
  try {
    return JSON.stringify(err)
  } catch {
    return 'Unknown auth error'
  }
}

export const login = async (payload: LoginPayload): Promise<void> => {
  try {
    const { error } = await authClient.signIn.email({
      email: payload.email,
      password: payload.password
    })
    if (error) {
      console.error('[Auth][front] login:api-error', error)
      throw error
    }
  } catch (err) {
    console.error('[Auth][front] login:exception', {
      message: toErrorMessage(err),
      ...authDebugContext()
    })
    throw err
  }
}

export const logout = async (): Promise<void> => {
  try {
    const { error } = await authClient.signOut()
    if (error) {
      console.error('[Auth][front] logout:api-error', error)
      throw error
    }
  } catch (err) {
    console.error('[Auth][front] logout:exception', {
      message: toErrorMessage(err),
      ...authDebugContext()
    })
    throw err
  } finally {
    clearBearerToken()
  }
}

export const signUp = async (payload: SignUpPayload): Promise<void> => {
  try {
    const { error } = await authClient.signUp.email({
      email: payload.email,
      password: payload.password,
      name: payload.name,
      firstname: payload.firstname
    })
    if (error) {
      console.error('[Auth][front] signup:api-error', error)
      throw error
    }
  } catch (err) {
    console.error('[Auth][front] signup:exception', {
      message: toErrorMessage(err),
      ...authDebugContext()
    })
    throw err
  }
}

/**
 * Returns the current session (user + session) or null. Used by axios interceptor
 * and components. Better Auth uses cookies; session.token can be sent as Bearer
 * if the backend accepts it.
 */
export const getSession = async (): Promise<{
  user: {
    id: string
    name?: string | null
    email: string
    image?: string | null
  }
  session: { token: string; expiresAt: Date; userId: string }
} | null> => {
  try {
    const { data } = await authClient.getSession()
    if (data === undefined || data === null) return null
    const { user, session } = data
    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        ...(user.image !== undefined && { image: user.image })
      },
      session
    }
  } catch (err) {
    console.error('[Auth][front] getSession:exception', {
      message: toErrorMessage(err),
      ...authDebugContext()
    })
    throw err
  }
}

/** Request a password reset email. Call from "Forgot password" page. */
export const requestPasswordReset = async (email: string): Promise<void> => {
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  try {
    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: `${origin}/reset-password`
    })
    if (error) {
      console.error('[Auth][front] forgot-password:api-error', error)
      throw error
    }
  } catch (err) {
    console.error('[Auth][front] forgot-password:exception', {
      message: toErrorMessage(err),
      ...authDebugContext()
    })
    throw err
  }
}

/** Request a new verification email for the given user email (Better Auth requires email in body). */
export const resendVerificationEmail = async (email: string): Promise<void> => {
  const trimmed = email?.trim()
  if (!trimmed) {
    throw new Error('emailVerificationDeliveryFailed')
  }
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const langSegment =
    typeof window !== 'undefined'
      ? (window.location.pathname.split('/').filter(Boolean)[0] ?? '')
      : ''
  const callbackURL = langSegment ? `${origin}/${langSegment}` : origin

  try {
    const client = authClient as unknown as {
      sendVerificationEmail?: (payload: {
        email: string
        callbackURL: string
      }) => Promise<{ error?: unknown }>
    }

    if (!client.sendVerificationEmail) {
      throw new Error('emailVerificationDeliveryFailed')
    }

    const { error } = await client.sendVerificationEmail({
      email: trimmed,
      callbackURL
    })
    if (error) {
      console.error('[Auth][front] resend-verification:api-error', error)
      throw error
    }
  } catch (err) {
    console.error('[Auth][front] resend-verification:exception', {
      message: toErrorMessage(err),
      callbackURL,
      ...authDebugContext()
    })
    throw err
  }
}

/** Reset password with the token from the email link. */
export const resetPassword = async (
  token: string,
  newPassword: string
): Promise<void> => {
  try {
    const { error } = await authClient.resetPassword({
      token,
      newPassword
    })
    if (error) {
      console.error('[Auth][front] reset-password:api-error', error)
      throw error
    }
  } catch (err) {
    console.error('[Auth][front] reset-password:exception', {
      message: toErrorMessage(err),
      ...authDebugContext()
    })
    throw err
  }
}

/** Change password when logged in. Optionally revoke all other sessions. */
export const changePassword = async (
  payload: PasswordPayload,
  revokeOtherSessions = true
): Promise<void> => {
  try {
    const { error } = await authClient.changePassword({
      currentPassword: payload.currentPassword,
      newPassword: payload.newPassword,
      revokeOtherSessions
    })
    if (error) {
      console.error('[Auth][front] change-password:api-error', error)
      throw error
    }
  } catch (err) {
    console.error('[Auth][front] change-password:exception', {
      message: toErrorMessage(err),
      ...authDebugContext()
    })
    throw err
  }
}
