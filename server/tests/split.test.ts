import { describe, expect, it } from 'vitest'
import { splitEqually } from '../src/services/split.js'

const total = (shares: { amount: number }[]) => shares.reduce((sum, s) => sum + s.amount, 0)

describe('splitEqually (US-03)', () => {
  it('AC1: 120.000đ between 4 members is 30.000đ each', () => {
    expect(splitEqually(120000, [1, 2, 3, 4], 1).map((s) => s.amount)).toEqual([30000, 30000, 30000, 30000])
  })

  it('AC2: 100.000đ between 3 gives the leftover đồng to the payer and adds up exactly', () => {
    const shares = splitEqually(100000, [4, 2, 7], 7)
    expect(shares).toEqual([
      { memberId: 2, amount: 33333 },
      { memberId: 4, amount: 33333 },
      { memberId: 7, amount: 33334 },
    ])
    expect(total(shares)).toBe(100000)
  })

  it('payer outside the group: leftover goes to the smallest member id; duplicates are merged', () => {
    expect(splitEqually(10000, [5, 3, 3, 9], 1)).toEqual([
      { memberId: 3, amount: 3334 },
      { memberId: 5, amount: 3333 },
      { memberId: 9, amount: 3333 },
    ])
  })

  it('shares always add up to the amount', () => {
    for (const amount of [1000, 1001, 99999, 100000000]) {
      for (let n = 1; n <= 8; n++) {
        const ids = Array.from({ length: n }, (_, i) => i + 1)
        expect(total(splitEqually(amount, ids, n))).toBe(amount)
      }
    }
  })

  it('no participants is a programming error', () => {
    expect(() => splitEqually(1000, [], 1)).toThrow()
  })
})
