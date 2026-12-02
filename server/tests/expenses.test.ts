// US-01 API tests (Supertest on the Express app, fresh SQLite file).
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createTestApp, type TestApp } from './helpers/test-app.js'

let t: TestApp
beforeAll(async () => { t = await createTestApp() })
afterAll(async () => { await t.cleanup() })

const valid = { description: '  Đi chợ  ', amount: 230000, payerName: ' Lan ', paidAt: '2026-12-01' }

describe('/api/expenses (US-01)', () => {
  it('AC3: invalid input returns 400 { error } and saves nothing', async () => {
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
      const response = await request(t.app).post('/api/expenses').send(body ?? 'null').type('json')
      expect(response.status, JSON.stringify(body)).toBe(400)
      expect(typeof response.body.error).toBe('string')
    }
    const malformed = await request(t.app).post('/api/expenses').type('json').send('{"amount":')
    expect(malformed.status).toBe(400)
    expect(await t.prisma.expense.count()).toBe(0)
  })

  it('AC1/AC4/AC5: create, read, update and delete an expense', async () => {
    const created = await request(t.app).post('/api/expenses').send(valid)
    expect(created.status).toBe(201)
    const expense = created.body
    expect(expense).toMatchObject({ id: expect.any(Number), description: 'Đi chợ', payerName: 'Lan', amount: 230000 })

    const url = `/api/expenses/${expense.id}`
    expect((await request(t.app).get(url)).body).toEqual(expense)
    expect((await request(t.app).get('/api/expenses')).body).toEqual([expense])

    const rejected = await request(t.app).put(url).send({ ...valid, amount: 0 })
    expect(rejected.status).toBe(400)
    expect((await t.prisma.expense.findUniqueOrThrow({ where: { id: expense.id } })).amount).toBe(230000)

    const updated = await request(t.app).put(url).send({ ...valid, amount: 250000 })
    expect(updated.status).toBe(200)
    expect(updated.body.amount).toBe(250000)

    expect((await request(t.app).delete(url)).status).toBe(204)
    expect(await t.prisma.expense.count()).toBe(0)
    const missing = await request(t.app).get(url)
    expect(missing.status).toBe(404)
    expect(missing.body.error).toBe('Không tìm thấy khoản chi.')
  })

  it('AC6: unknown ids return 404 { error }', async () => {
    for (const id of ['999999', 'abc', '0']) {
      const url = `/api/expenses/${id}`
      expect((await request(t.app).get(url)).status).toBe(404)
      expect((await request(t.app).put(url).send(valid)).status).toBe(404)
      const deleted = await request(t.app).delete(url)
      expect(deleted.status).toBe(404)
      expect(deleted.body.error).toBe('Không tìm thấy khoản chi.')
    }
  })

  it('list is ordered by paidAt desc, newest first', async () => {
    await request(t.app).post('/api/expenses').send({ ...valid, description: 'Cũ', paidAt: '2026-11-01' })
    await request(t.app).post('/api/expenses').send({ ...valid, description: 'Mới', paidAt: '2026-11-30' })
    const list = (await request(t.app).get('/api/expenses')).body
    expect(list.map((e: { description: string }) => e.description)).toEqual(['Mới', 'Cũ'])
    await t.prisma.expense.deleteMany()
  })
})
