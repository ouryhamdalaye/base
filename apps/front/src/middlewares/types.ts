import type { NextFetchEvent, NextRequest } from 'next/server'

export type Middleware = (
  req: NextRequest,
  event: NextFetchEvent
) => Promise<Response> | Response

export type MiddlewareFactory = (next: Middleware) => Middleware
