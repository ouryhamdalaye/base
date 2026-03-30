import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { CookiesProviderWrapper } from './CookiesProviderWrapper'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin']
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin']
})

export const metadata: Metadata = {
  title: 'Base',
  description: 'Base template',
  referrer: 'no-referrer',
  icons: {
    // Served from src/app/icon.ico so it's always included in the build (works in prod)
    icon: '/icon.ico'
  }
}

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <CookiesProviderWrapper>{children}</CookiesProviderWrapper>
      </body>
    </html>
  )
}
