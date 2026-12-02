import { vi } from 'vitest'

type Reply = { status?: number; body?: unknown }

// Stubs global fetch with one reply per "METHOD path" (path without query string).
// Only the network is faked: the components and API helpers under test run for real.
export function fakeFetch(routes: Record<string, Reply | ((body: unknown) => Reply)>) {
  const calls: { method: string; url: string; body: unknown }[] = []
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    calls.push({ method, url, body })
    const route = routes[`${method} ${url.split('?')[0]}`]
    if (!route) throw new Error(`Unexpected request ${method} ${url}`)
    const reply = typeof route === 'function' ? route(body) : route
    return new Response(reply.status === 204 ? null : JSON.stringify(reply.body ?? null), {
      status: reply.status ?? 200,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  vi.stubGlobal('fetch', fetchMock)
  return calls
}
