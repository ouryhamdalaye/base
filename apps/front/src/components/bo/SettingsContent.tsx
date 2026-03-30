'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

import { useSession } from '@/lib/auth-client'
import { useT } from '@/i18n/client'
import { PermissionsSettingsTab } from '@/components/bo/PermissionsSettingsTab'
import { RolesSettingsTab } from '@/components/bo/RolesSettingsTab'

type SettingsTab = 'roles' | 'permissions'

export function SettingsContent() {
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const tAdmin = useT('admin')
  const tUi = useT('ui')
  const [tab, setTab] = useState<SettingsTab>('roles')

  useEffect(() => {
    if (isPending) return
    if (!session) {
      router.replace(`/login?next=/bo/administration/settings`)
    }
  }, [session, isPending, router])

  if (isPending || !session) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center p-4">
        <p className="text-sm text-zinc-500">{tUi('ui.loading')}</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6">
      <h1 className="text-primary text-xl font-semibold">
        {tAdmin('administration.settings.title')}
      </h1>

      <div
        className="mt-4 inline-flex w-fit rounded-lg border border-zinc-200 bg-zinc-100 p-0.5"
        role="tablist"
        aria-label={tAdmin('administration.settings.title')}
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'roles'}
          className={
            'rounded-md px-4 py-2 text-sm font-medium transition-colors ' +
            (tab === 'roles'
              ? 'bg-white text-zinc-900 shadow-sm'
              : 'text-zinc-600')
          }
          onClick={() => setTab('roles')}
        >
          {tAdmin('administration.settings.roles.title')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'permissions'}
          className={
            'rounded-md px-4 py-2 text-sm font-medium transition-colors ' +
            (tab === 'permissions'
              ? 'bg-white text-zinc-900 shadow-sm'
              : 'text-zinc-600')
          }
          onClick={() => setTab('permissions')}
        >
          {tAdmin('administration.settings.permissions.title')}
        </button>
      </div>

      <div className="mt-6">
        {tab === 'roles' && <RolesSettingsTab />}
        {tab === 'permissions' && <PermissionsSettingsTab />}
      </div>
    </div>
  )
}
