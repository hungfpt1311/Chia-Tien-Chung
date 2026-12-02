// US-03 API tests: expenses inside a household are split between the chosen members.
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createTestApp, type TestApp } from './helpers/test-app.js'

let t: TestApp
let householdId: number
let ids: Record<string, number>
const day = '2026-12-01'

beforeAll(async () => {
  t = await createTestApp()
  const created = (await request(t.app).post('/api/households').send({ name: 'Phòng 302', memberName: 'Lan' })).body
  householdId = created.household.id
  for (const name of ['Minh', 'Hà', 'Tú']) {
    await request(t.app).post('/api/households/join').send({ inviteCode: created.household.inviteCode, memberName: name })
  }
  const household = (await request(t.app).get(`/api/households/${householdId}`)).body
  ids = Object.fromEntries(household.members.map((m: { name: string; id: number }) => [m.name, m.id]))
})
afterAll(async () => { await t.cleanup() })

const expense = (amount: number, payer: string, participants: string[]) => ({
  description: 'Đi chợ',
  amount,
  paidAt: day,
  householdId,
  payerId: ids[payer],
  participantIds: participants.map((name) => ids[name]),
})
const post = (body: unknown) => request(t.app).post('/api/expenses').send(body as object)

describe('/api/expenses in a household (US-03)', () => {
  it('AC1: 120.000đ shared by all 4 members is 30.000đ each', async () => {
    const response = await post(expense(120000, 'Lan', ['Lan', 'Minh', 'Hà', 'Tú']))
    expect(response.status).toBe(201)
    expect(response.body.payerName).toBe('Lan')
    expect(response.body.shares.map((s: { amount: number }) => s.amount)).toEqual([30000, 30000, 30000, 30000])
  })

  it('AC2: 100.000đ shared by 3 is 33.333 / 33.333 / 33.334 with the leftover on the payer', async () => {
    const response = await post(expense(100000, 'Hà', ['Lan', 'Minh', 'Hà']))
    expect(response.status).toBe(201)
    const { id, shares } = response.body
    const byMember = Object.fromEntries(shares.map((s: { memberId: number; amount: number }) => [s.memberId, s.amount]))
    expect(byMember).toEqual({ [ids.Lan]: 33333, [ids.Minh]: 33333, [ids['Hà']]: 33334 })

    // Editing re-splits: now only Lan and Minh share 50.000đ.
    const edited = await request(t.app).put(`/api/expenses/${id}`).send(expense(50000, 'Hà', ['Lan', 'Minh']))
    expect(edited.status).toBe(200)
    expect(edited.body.shares.map((s: { amount: number }) => s.amount)).toEqual([25000, 25000])
    expect(await t.prisma.expenseShare.count({ where: { expenseId: id } })).toBe(2)

    expect((await request(t.app).delete(`/api/expenses/${id}`)).status).toBe(204)
    expect(await t.prisma.expenseShare.count({ where: { expenseId: id } })).toBe(0)
  })

  it('AC3: no participants is rejected with 400 and nothing is saved', async () => {
    const before = await t.prisma.expense.count()
    const response = await post(expense(90000, 'Lan', []))
    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Chọn ít nhất 1 người cùng chia.')
    expect(await t.prisma.expense.count()).toBe(before)
  })

  it('members of another household or mixed fields are rejected', async () => {
    const other = (await request(t.app).post('/api/households').send({ name: 'Nhà khác', memberName: 'Khách' })).body
    const outsider = await post({ ...expense(30000, 'Lan', ['Lan']), participantIds: [ids.Lan, other.member.id] })
    expect(outsider.status).toBe(400)
    expect(outsider.body.error).toBe('Người trả hoặc người cùng chia không thuộc nhà này.')

    expect((await post({ ...expense(30000, 'Lan', ['Lan']), payerName: 'Lan' })).status).toBe(400)
    expect((await post({ description: 'x', amount: 5000, paidAt: day, payerName: 'A', participantIds: [1] })).status).toBe(400)
  })

  it('editing an expense to include an outsider is rejected and keeps the old split', async () => {
    const created = (await post(expense(60000, 'Lan', ['Lan', 'Minh']))).body
    const other = (await request(t.app).post('/api/households').send({ name: 'Nhà B', memberName: 'Người lạ' })).body
    const edited = await request(t.app)
      .put(`/api/expenses/${created.id}`)
      .send({ ...expense(60000, 'Lan', ['Lan']), participantIds: [ids.Lan, other.member.id] })
    expect(edited.status).toBe(400)
    expect(edited.body.error).toBe('Người trả hoặc người cùng chia không thuộc nhà này.')
    const shares = await t.prisma.expenseShare.findMany({ where: { expenseId: created.id }, orderBy: { memberId: 'asc' } })
    expect(shares.map((s) => [s.memberId, s.amount])).toEqual([[ids.Lan, 30000], [ids.Minh, 30000]])
  })

  it('a payer from another household is rejected', async () => {
    const other = (await request(t.app).post('/api/households').send({ name: 'Nhà C', memberName: 'Khách' })).body
    const response = await post({ ...expense(30000, 'Lan', ['Lan']), payerId: other.member.id })
    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Người trả hoặc người cùng chia không thuộc nhà này.')
  })

  it('?householdId= lists only that household and includes shares', async () => {
    await post({ description: 'Không thuộc nhà', amount: 5000, payerName: 'A', paidAt: day })
    const list = (await request(t.app).get(`/api/expenses?householdId=${householdId}`)).body
    expect(list.length).toBeGreaterThanOrEqual(1)
    expect(list.every((e: { householdId: number; shares: unknown[] }) => e.householdId === householdId && e.shares.length > 0)).toBe(true)
    expect((await request(t.app).get('/api/expenses?householdId=abc')).body).toEqual([])
  })
})
