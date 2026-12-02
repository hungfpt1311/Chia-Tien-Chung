// US-04 client tests (written before the implementation).
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import BalancesCard from '../components/balances-card.tsx'
import { formatBalance } from '../format.ts'
import { fakeFetch } from './fake-fetch.ts'

const plain = (text: string | null | undefined) => text?.replace(/\s/g, ' ')

describe('formatBalance (US-04)', () => {
  it('AC1 format: "+90.000 ₫" for money owed to you, "−30.000 ₫" (minus sign) for money you owe', () => {
    expect(plain(formatBalance(90000))).toBe('+90.000 ₫')
    expect(plain(formatBalance(-30000))).toBe('−30.000 ₫')
    expect(plain(formatBalance(0))).toBe('0 ₫')
  })
})

describe('BalancesCard (US-04)', () => {
  it('AC1: shows every member with their balance from the API', async () => {
    const calls = fakeFetch({
      'GET /api/households/7/balances': {
        body: [
          { memberId: 1, name: 'Lan', balance: 90000 },
          { memberId: 2, name: 'Minh', balance: -30000 },
          { memberId: 3, name: 'Hà', balance: -30000 },
          { memberId: 4, name: 'Tú', balance: -30000 },
        ],
      },
    })
    render(<BalancesCard householdId={7} memberId={2} refreshKey={0} />)
    expect(screen.getByRole('heading', { name: 'Số dư' })).toBeVisible()
    const rows = await screen.findAllByRole('listitem')
    expect(rows.map((row) => plain(row.textContent))).toEqual([
      'Lan+90.000 ₫',
      'Minh (bạn)−30.000 ₫',
      'Hà−30.000 ₫',
      'Tú−30.000 ₫',
    ])
    expect(calls).toHaveLength(1)
  })

  it('loads again when the expenses change (refreshKey)', async () => {
    let balance = 0
    const calls = fakeFetch({
      'GET /api/households/7/balances': () => ({ body: [{ memberId: 1, name: 'Lan', balance }] }),
    })
    const { rerender } = render(<BalancesCard householdId={7} memberId={1} refreshKey={0} />)
    expect(plain((await screen.findByRole('listitem')).textContent)).toBe('Lan (bạn)0 ₫')
    balance = 50000
    rerender(<BalancesCard householdId={7} memberId={1} refreshKey={1} />)
    expect(await screen.findByText(/\+50\.000/)).toBeVisible()
    expect(calls).toHaveLength(2)
  })
})
