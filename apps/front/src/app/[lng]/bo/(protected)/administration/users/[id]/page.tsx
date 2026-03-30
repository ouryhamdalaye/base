'use client'

import { useParams } from 'next/navigation'

import { UserRolesContent } from '@/components/bo/UserRolesContent'
import { useT } from '@/i18n/client'

export default function UserDetailPage() {
  const params = useParams<{ id: string }>()
  const userId = params?.id
  const tUi = useT('ui')

  if (!userId || typeof userId !== 'string') {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <p className="text-sm text-zinc-500">{tUi('ui.invalidUser')}</p>
      </div>
    )
  }

  return <UserRolesContent userId={userId} />
}
