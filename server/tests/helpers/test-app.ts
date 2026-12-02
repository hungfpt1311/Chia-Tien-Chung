// Shared setup for API tests: the Express app (no listen) on a fresh SQLite file per test file.
// Never touches server/prisma/dev.db.
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PrismaClient } from '@prisma/client'
import { createApp } from '../../src/app.js'

const require = createRequire(import.meta.url)
const serverDir = fileURLToPath(new URL('../../', import.meta.url))

export type TestApp = { app: ReturnType<typeof createApp>; prisma: PrismaClient; cleanup: () => Promise<void> }

export async function createTestApp(): Promise<TestApp> {
  const directory = await mkdtemp(join(serverDir, 'prisma', '.test-'))
  const url = 'file:./' + basename(directory) + '/test.db'
  execFileSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'], {
    cwd: serverDir,
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  })
  const prisma = new PrismaClient({ datasourceUrl: url })
  return {
    app: createApp(prisma),
    prisma,
    cleanup: async () => {
      await prisma.$disconnect()
      await rm(directory, { recursive: true, force: true })
    },
  }
}
