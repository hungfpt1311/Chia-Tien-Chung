// US-04 unit tests for computeBalances (written before the implementation).
import { describe, expect, it } from 'vitest'
import { computeBalances } from '../src/services/balances.js'

const members = [
  { id: 1, name: 'Lan' },
  { id: 2, name: 'Minh' },
  { id: 3, name: 'Hà' },
  { id: 4, name: 'Tú' },
]
const expense = (payerId: number, amount: number, shares: [number, number][]) => ({
  payerId,
  amount,
  shares: shares.map(([memberId, share]) => ({ memberId, amount: share })),
})
const sum = (rows: { balance: number }[]) => rows.reduce((total, row) => total + row.balance, 0)

describe('computeBalances (US-04)', () => {
  it('AC1: Lan pays 120.000đ split by 4 → Lan +90.000, everyone else −30.000', () => {
    const rows = computeBalances(members, [expense(1, 120000, [[1, 30000], [2, 30000], [3, 30000], [4, 30000]])])
    expect(rows).toEqual([
      { memberId: 1, name: 'Lan', balance: 90000 },
      { memberId: 2, name: 'Minh', balance: -30000 },
      { memberId: 3, name: 'Hà', balance: -30000 },
      { memberId: 4, name: 'Tú', balance: -30000 },
    ])
  })

  it('AC2: several expenses (leftover đồng, payer not sharing) add up to exactly 0', () => {
    const rows = computeBalances(members, [
      expense(1, 120000, [[1, 30000], [2, 30000], [3, 30000], [4, 30000]]),
      expense(3, 100000, [[1, 33333], [2, 33333], [3, 33334]]),
      expense(4, 50000, [[2, 50000]]),
    ])
    expect(rows.map((r) => [r.name, r.balance])).toEqual([
      ['Lan', 56667],
      ['Minh', -113333],
      ['Hà', 36666],
      ['Tú', 20000],
    ])
    expect(sum(rows)).toBe(0)
  })

  it('members without any expense are listed with 0', () => {
    expect(computeBalances(members, [])).toEqual(members.map((m) => ({ memberId: m.id, name: m.name, balance: 0 })))
  })
})
