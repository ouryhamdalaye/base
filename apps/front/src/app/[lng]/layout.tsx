import type { Languages } from '@/types/language'
import { generateMetadata as generateMetadataUtil } from '@/utils/functions/generateMetadata'
import { languages } from '@/i18n/settings'
import Script from 'next/script'

import { SetLangAttribute } from './SetLangAttribute'

export async function generateMetadata({
  params
}: {
  params: Promise<{ lng: string }>
}) {
  const { lng } = await params
  return generateMetadataUtil(lng as Languages)
}

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode
  params: Promise<{ lng: string }>
}) {
  const { lng } = await params
  const locale = languages.includes(lng as Languages)
    ? (lng as Languages)
    : ('fr' as Languages)
  return (
    <>
      <Script
        id="i18n-lng"
        strategy="beforeInteractive"
        dangerouslySetInnerHTML={{
          __html: `window.__I18N_LNG__="${locale}";`
        }}
      />
      <SetLangAttribute lng={locale} />
      {children}
    </>
  )
}
