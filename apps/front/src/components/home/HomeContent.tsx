'use client'

import { useT } from '@/i18n/client'
import { Navbar } from '@/components/Navbar'

export function HomeContent() {
  const tCommon = useT('common')

  return (
    <div className="bg-background flex min-h-screen flex-col font-sans">
      <Navbar />
      <main className="mx-auto w-full max-w-md flex-1 px-6 py-12">
        <h1 className="text-primary mb-8 text-2xl font-semibold">
          {tCommon('welcome')}
        </h1>
      </main>
    </div>
  )
}
