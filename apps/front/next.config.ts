import type { NextConfig } from 'next'

import { env } from '@/lib/env/client'

const nextConfig: NextConfig = {
  rewrites: async () => {
    return [
      {
        source: '/api/:path*',
        destination: `${env.NEXT_PUBLIC_API_URL}/api/:path*`
      }
    ]
  },
  headers: async () => {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Referrer-Policy',
            value: 'no-referrer'
          }
        ]
      }
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cpockqngpumcqfhzoswz.supabase.co',
        pathname: '/**'
      },
      new URL(`${env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54921'}/**`),
      {
        protocol: 'https',
        hostname: 'cours.actheo.ch',
        pathname: '/**'
      }
    ],
    contentDispositionType: 'inline'
  },
  experimental: {
    viewTransition: true
  }
}

export default nextConfig
