import { AuthPageLayout } from '@/components/auth/AuthPageLayout'
import { InvalidResetLinkMessage } from '@/components/auth/InvalidResetLinkMessage'
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm'

type Props = {
  searchParams: Promise<{ token?: string; error?: string }>
}

export default async function ResetPasswordPage({ searchParams }: Props) {
  const { token, error } = await searchParams

  if (error === 'INVALID_TOKEN' || !token) {
    return (
      <AuthPageLayout>
        <InvalidResetLinkMessage />
      </AuthPageLayout>
    )
  }

  return (
    <AuthPageLayout>
      <ResetPasswordForm token={token} />
    </AuthPageLayout>
  )
}
