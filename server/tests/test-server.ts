// Shared setup for API tests: a fresh SQLite file per test file, never server/prisma/dev.db.
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import type { Server } from 'node:http'
import { createRequire } from 'node:module'
import type { AddressInfo } from 'node:net'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PrismaClient } from '@prisma/client'
import { createApp } from '../src/app.js'

const require = createRequire(import.meta.url)

export type TestServer = { prisma: PrismaClient; api: string; close: () => Promise<void> }

export async function startTestServer(): Promise<TestServer> {
  const prismaDir = fileURLToPath(new URL('../prisma/', import.meta.url))
  const directory = await mkdtemp(join(prismaDir, '.test-'))
  const url = 'file:./' + basename(directory) + '/test.db'
  execFileSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  })
  const prisma = new PrismaClient({ datasourceUrl: url })
  const server: Server = createApp(prisma).listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    prisma,
    api: `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`,
    close: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()))
      await prisma.$disconnect()
      await rm(directory, { recursive: true, force: true })
    },
  }
}

export function send(method: string, url: string, body: unknown) {
  return fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
}
