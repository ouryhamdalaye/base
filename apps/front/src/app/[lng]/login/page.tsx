import { AuthPageLayout } from '@/components/auth/AuthPageLayout'
import { LoginForm } from '@/components/auth/LoginForm'

function sanitizeNextPath(value?: string): string | null {
  if (!value) return null
  if (!value.startsWith('/')) return null
  if (value.startsWith('//')) return null
  if (value.includes('://')) return null
  if (value.includes('\\')) return null
  return value
}

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const safeNext = sanitizeNextPath(next)

  return (
    <AuthPageLayout>
      <LoginForm nextUrl={safeNext} />
    </AuthPageLayout>
  )
}
