// US-01 API tests. Each run uses a fresh temporary SQLite file, never server/prisma/dev.db.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import type { AddressInfo } from 'node:net'
import { basename, join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { PrismaClient } from '@prisma/client'
import type { Server } from 'node:http'
import { createApp } from '../src/app.js'

const require = createRequire(import.meta.url)
const prismaDir = fileURLToPath(new URL('../prisma/', import.meta.url))

let directory: string
let prisma: PrismaClient
let server: Server
let base: string

const valid = { description: '  Đi chợ  ', amount: 230000, payerName: ' Lan ', paidAt: '2026-12-01' }

function send(method: string, url: string, body: unknown) {
  return fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
}

before(async () => {
  directory = await mkdtemp(join(prismaDir, '.test-'))
  const url = 'file:./' + basename(directory) + '/test.db'
  execFileSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  })
  prisma = new PrismaClient({ datasourceUrl: url })
  server = createApp(prisma).listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/expenses`
})

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()))
  await prisma.$disconnect()
  await rm(directory, { recursive: true, force: true })
})

test('US-01 AC3: invalid input returns 400 { error } and saves nothing', async () => {
  const invalid = [
    null,
    { ...valid, description: '   ' },
    { ...valid, description: 'a'.repeat(81) },
    { ...valid, amount: 0 },
    { ...valid, amount: -5000 },
    { ...valid, amount: 1500.5 },
    { ...valid, amount: '230000' },
    { ...valid, payerName: '' },
    { ...valid, paidAt: '01/12/2026' },
    { ...valid, paidAt: '2026-02-30' },
    { ...valid, paidAt: '2999-01-01' },
    { ...valid, extra: true },
  ]
  for (const body of invalid) {
    const response = await send('POST', base, body)
    assert.equal(response.status, 400, JSON.stringify(body))
    assert.equal(typeof (await response.json()).error, 'string')
  }
  const malformed = await fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"amount":' })
  assert.equal(malformed.status, 400)
  assert.equal(await prisma.expense.count(), 0)
})

test('US-01 AC1/AC4/AC5: create, read, update and delete an expense', async () => {
  const created = await send('POST', base, valid)
  assert.equal(created.status, 201)
  const expense = await created.json()
  assert.equal(expense.description, 'Đi chợ')
  assert.equal(expense.payerName, 'Lan')
  assert.equal(expense.amount, 230000)

  const url = `${base}/${expense.id}`
  assert.deepEqual(await (await fetch(url)).json(), expense)
  assert.deepEqual(await (await fetch(base)).json(), [expense])

  const rejected = await send('PUT', url, { ...valid, amount: 0 })
  assert.equal(rejected.status, 400)
  assert.equal((await prisma.expense.findUniqueOrThrow({ where: { id: expense.id } })).amount, 230000)

  const updated = await send('PUT', url, { ...valid, amount: 250000 })
  assert.equal(updated.status, 200)
  assert.equal((await updated.json()).amount, 250000)

  assert.equal((await fetch(url, { method: 'DELETE' })).status, 204)
  assert.equal(await prisma.expense.count(), 0)
  const missing = await fetch(url)
  assert.equal(missing.status, 404)
  assert.equal(typeof (await missing.json()).error, 'string')
})

test('US-01 AC6: unknown ids return 404 { error }', async () => {
  for (const id of ['999999', 'abc', '0']) {
    const url = `${base}/${id}`
    assert.equal((await fetch(url)).status, 404)
    assert.equal((await send('PUT', url, valid)).status, 404)
    const deleted = await fetch(url, { method: 'DELETE' })
    assert.equal(deleted.status, 404)
    assert.equal(typeof (await deleted.json()).error, 'string')
  }
})

test('list is ordered by paidAt desc, newest first', async () => {
  await send('POST', base, { ...valid, description: 'Cũ', paidAt: '2026-11-01' })
  await send('POST', base, { ...valid, description: 'Mới', paidAt: '2026-11-30' })
  const list = await (await fetch(base)).json()
  assert.deepEqual(list.map((e: { description: string }) => e.description), ['Mới', 'Cũ'])
  await prisma.expense.deleteMany()
})
