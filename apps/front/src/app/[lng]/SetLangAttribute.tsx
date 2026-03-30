'use client'

import { useEffect } from 'react'

import type { Languages } from '@/types/language'

export function SetLangAttribute({ lng }: { lng: Languages }) {
  useEffect(() => {
    document.documentElement.lang = lng
  }, [lng])
  return null
}
