'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'

import { Navbar } from '@/components/Navbar'
import { useT } from '@/i18n/client'

export default function DashboardPage() {
  const params = useParams<{ lng?: string }>()
  const lng = params?.lng ?? 'fr'
  const tAdmin = useT('admin')

  return (
    <div className="bg-background flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-4 px-4 py-12">
        <h1 className="text-primary text-xl font-semibold">
          {tAdmin('dashboard.name')}
        </h1>
        <p className="text-zinc-500">{tAdmin('dashboard.comingSoon')}</p>
        <Link
          href={`/${lng}`}
          className="text-primary text-sm font-medium underline hover:no-underline"
        >
          ← {tAdmin('dashboard.backToHome')}
        </Link>
      </main>
    </div>
  )
}
