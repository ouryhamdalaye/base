import type { Metadata } from 'next'

import { initTranslations } from '@/i18n/server'
import type { Languages } from '@/types/language'

/**
 * Builds Next.js metadata (title, description, openGraph) using the metadata namespace.
 */
export async function generateMetadata(lng: Languages): Promise<Metadata> {
  const { t: rawT } = await initTranslations(lng, 'metadata')
  const t = rawT as (key: string) => string
  return {
    title: t('title'),
    description: t('description'),
    openGraph: {
      title: t('title'),
      description: t('description')
    }
  }
}
