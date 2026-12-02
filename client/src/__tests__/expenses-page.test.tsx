import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Household } from '../api/households.ts'
import ExpensesPage from '../pages/expenses-page.tsx'
import { fakeFetch } from './fake-fetch.ts'

const household: Household = {
  id: 1,
  name: 'Phòng 302',
  inviteCode: 'G8EKVEXZ',
  createdAt: '',
  members: ['Lan', 'Minh', 'Hà', 'Tú'].map((name, i) => ({ id: i + 1, name, householdId: 1 })),
}
const nbsp = (text: string | null) => text?.replace(/\s/g, ' ')

describe('ExpensesPage (US-03)', () => {
  it('AC3: unticking everyone shows "Chọn ít nhất 1 người cùng chia." and sends no POST', async () => {
    const calls = fakeFetch({ 'GET /api/expenses': { body: [] } })
    render(<ExpensesPage household={household} memberId={1} />)
    await screen.findByText('Chưa có khoản chi nào.')
    await userEvent.type(screen.getByLabelText('Nội dung'), 'Trà sữa')
    await userEvent.type(screen.getByLabelText('Số tiền (VND)'), '90000')
    for (const name of ['Lan', 'Minh', 'Hà', 'Tú']) await userEvent.click(screen.getByRole('checkbox', { name }))
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Chọn ít nhất 1 người cùng chia.')
    expect(calls.filter((c) => c.method === 'POST')).toEqual([])
  })

  it('sends the payer and the ticked members, defaulting to me and the whole household', async () => {
    const calls = fakeFetch({
      'GET /api/expenses': { body: [] },
      'POST /api/expenses': (body) => ({ status: 201, body }),
    })
    render(<ExpensesPage household={household} memberId={2} />)
    await screen.findByText('Chưa có khoản chi nào.')
    await userEvent.type(screen.getByLabelText('Nội dung'), 'Tiền điện')
    await userEvent.type(screen.getByLabelText('Số tiền (VND)'), '100000')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Tú' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }))
    await screen.findByRole('button', { name: 'Lưu' })
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({
      description: 'Tiền điện',
      amount: 100000,
      householdId: 1,
      payerId: 2,
      participantIds: [1, 2, 3],
    })
  })

  it('lists each expense with who shares it and how much', async () => {
    fakeFetch({
      'GET /api/expenses': {
        body: [{
          id: 9, description: 'Đi chợ', amount: 100000, paidAt: '2026-12-01', payerName: 'Minh', householdId: 1, payerId: 2,
          shares: [{ memberId: 1, amount: 33333 }, { memberId: 2, amount: 33334 }, { memberId: 3, amount: 33333 }],
          createdAt: '', updatedAt: '',
        }],
      },
    })
    render(<ExpensesPage household={household} memberId={1} />)
    const shares = await screen.findByText(/^Chia cho:/)
    expect(nbsp(shares.textContent)).toBe('Chia cho: Lan 33.333 ₫ · Minh 33.334 ₫ · Hà 33.333 ₫')
  })
})
