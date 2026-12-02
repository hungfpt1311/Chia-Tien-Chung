// US-04 API tests for GET /api/households/:id/balances (written before the implementation).
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createTestApp, type TestApp } from './helpers/test-app.js'

let t: TestApp

async function createHousehold(names: string[]) {
  const created = (await request(t.app).post('/api/households').send({ name: 'Phòng 302', memberName: names[0] })).body
  for (const name of names.slice(1)) {
    await request(t.app).post('/api/households/join').send({ inviteCode: created.household.inviteCode, memberName: name })
  }
  const household = (await request(t.app).get(`/api/households/${created.household.id}`)).body
  const ids: Record<string, number> = Object.fromEntries(household.members.map((m: { name: string; id: number }) => [m.name, m.id]))
  const add = async (payer: string, amount: number, participants: string[]) => {
    const response = await request(t.app).post('/api/expenses').send({
      description: 'Khoản chung',
      amount,
      paidAt: '2026-12-01',
      householdId: household.id,
      payerId: ids[payer],
      participantIds: participants.map((name) => ids[name]),
    })
    expect(response.status).toBe(201)
    return response.body.id as number
  }
  const balances = async () => {
    const response = await request(t.app).get(`/api/households/${household.id}/balances`)
    expect(response.status).toBe(200)
    return response.body as { memberId: number; name: string; balance: number }[]
  }
  return { id: household.id as number, ids, add, balances }
}
const byName = (rows: { name: string; balance: number }[]) => rows.map((r) => [r.name, r.balance])
const sum = (rows: { balance: number }[]) => rows.reduce((total, row) => total + row.balance, 0)

beforeAll(async () => { t = await createTestApp() })
afterAll(async () => { await t.cleanup() })

describe('GET /api/households/:id/balances (US-04)', () => {
  it('AC1: Lan pays 120.000đ for all 4 → Lan +90.000, the other three −30.000', async () => {
    const house = await createHousehold(['Lan', 'Minh', 'Hà', 'Tú'])
    await house.add('Lan', 120000, ['Lan', 'Minh', 'Hà', 'Tú'])
    const rows = await house.balances()
    expect(rows).toEqual([
      { memberId: house.ids.Lan, name: 'Lan', balance: 90000 },
      { memberId: house.ids.Minh, name: 'Minh', balance: -30000 },
      { memberId: house.ids['Hà'], name: 'Hà', balance: -30000 },
      { memberId: house.ids['Tú'], name: 'Tú', balance: -30000 },
    ])
  })

  it('AC2: the total is exactly 0, and it stays 0 after editing and deleting expenses', async () => {
    const house = await createHousehold(['Lan', 'Minh', 'Hà', 'Tú'])
    await house.add('Lan', 120000, ['Lan', 'Minh', 'Hà', 'Tú'])
    const second = await house.add('Hà', 100000, ['Lan', 'Minh', 'Hà'])
    const third = await house.add('Tú', 50000, ['Minh'])
    let rows = await house.balances()
    expect(byName(rows)).toEqual([['Lan', 56667], ['Minh', -113333], ['Hà', 36666], ['Tú', 20000]])
    expect(sum(rows)).toBe(0)

    // Edit: the 100.000đ becomes 70.000đ shared by Lan and Hà only.
    const edited = await request(t.app).put(`/api/expenses/${second}`).send({
      description: 'Khoản chung', amount: 70000, paidAt: '2026-12-01',
      householdId: house.id, payerId: house.ids['Hà'], participantIds: [house.ids.Lan, house.ids['Hà']],
    })
    expect(edited.status).toBe(200)
    expect((await request(t.app).delete(`/api/expenses/${third}`)).status).toBe(204)
    rows = await house.balances()
    expect(byName(rows)).toEqual([['Lan', 55000], ['Minh', -30000], ['Hà', 5000], ['Tú', -30000]])
    expect(sum(rows)).toBe(0)
  })

  it('only counts expenses of this household (not other households, not US-01 expenses)', async () => {
    const house = await createHousehold(['An', 'Bình'])
    const other = await createHousehold(['Chi', 'Dũng'])
    await other.add('Chi', 80000, ['Chi', 'Dũng'])
    await request(t.app).post('/api/expenses').send({ description: 'Không có nhà', amount: 9000, payerName: 'An', paidAt: '2026-12-01' })
    expect(byName(await house.balances())).toEqual([['An', 0], ['Bình', 0]])
  })

  it('unknown household returns 404 { error }', async () => {
    for (const id of ['999999', 'abc']) {
      const response = await request(t.app).get(`/api/households/${id}/balances`)
      expect(response.status).toBe(404)
      expect(response.body).toEqual({ error: 'Không tìm thấy nhà.' })
    }
  })
})
