'use client'

import { RequireRolesGuard } from '@/components/auth/RequireRolesGuard'

/** Roles are resolved per-route in route-guard (dashboard vs administration). */
export default function BoLayout({ children }: { children: React.ReactNode }) {
  return <RequireRolesGuard>{children}</RequireRolesGuard>
}
