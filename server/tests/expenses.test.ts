// US-01 API tests (Supertest on the Express app, fresh SQLite file).
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createTestApp, type TestApp } from './helpers/test-app.js'

let t: TestApp
beforeAll(async () => { t = await createTestApp() })
afterAll(async () => { await t.cleanup() })

const valid = { description: '  Đi chợ  ', amount: 230000, payerName: ' Lan ', paidAt: '2026-12-01' }

describe('/api/expenses (US-01)', () => {
  it('AC3: invalid input returns 400 with the exact reason and saves nothing', async () => {
    // Weak-test fix: this used to check only `typeof error === 'string'`, which passed for any
    // message, including zod's English default for unknown keys. Each case now names its reason.
    const invalid: [object, string][] = [
      [{ ...valid, description: '   ' }, 'Nhập nội dung khoản chi.'],
      [{ ...valid, description: 'a'.repeat(81) }, 'Nội dung tối đa 80 ký tự.'],
      [{ ...valid, amount: 0 }, 'Số tiền tối thiểu là 1.000đ.'],
      [{ ...valid, amount: -5000 }, 'Số tiền tối thiểu là 1.000đ.'],
      [{ ...valid, amount: 1500.5 }, 'Số tiền phải là số nguyên (VND).'],
      [{ ...valid, amount: '230000' }, 'Số tiền phải là một số.'],
      [{ ...valid, amount: 100_000_001 }, 'Số tiền tối đa là 100.000.000đ.'],
      [{ ...valid, payerName: '' }, 'Nhập tên người trả.'],
      [{ ...valid, paidAt: '01/12/2026' }, 'Ngày chi phải có dạng YYYY-MM-DD.'],
      [{ ...valid, paidAt: '2026-02-30' }, 'Ngày chi không hợp lệ.'],
      [{ ...valid, paidAt: '2999-01-01' }, 'Ngày chi không được ở tương lai.'],
      [{ ...valid, extra: true }, 'Trường không được hỗ trợ: extra.'],
    ]
    for (const [body, reason] of invalid) {
      const response = await request(t.app).post('/api/expenses').send(body)
      expect(response.status, JSON.stringify(body)).toBe(400)
      expect(response.body, JSON.stringify(body)).toEqual({ error: reason })
    }
    const malformed = await request(t.app).post('/api/expenses').type('json').send('{"amount":')
    expect(malformed.status).toBe(400)
    expect(malformed.body).toEqual({ error: 'Dữ liệu gửi lên không phải JSON hợp lệ.' })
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

  it('a body larger than 16 kB is rejected with 413 and nothing is saved', async () => {
    const response = await request(t.app).post('/api/expenses').send({ ...valid, description: 'x'.repeat(20_000) })
    expect(response.status).toBe(413)
    expect(response.body).toEqual({ error: 'Dữ liệu gửi lên quá lớn.' })
    expect(await t.prisma.expense.count()).toBe(0)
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
