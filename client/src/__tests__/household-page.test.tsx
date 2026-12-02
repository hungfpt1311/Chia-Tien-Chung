import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import HouseholdPage from '../pages/household-page.tsx'
import { fakeFetch } from './fake-fetch.ts'

const form = (heading: string) => screen.getByRole('heading', { name: heading }).closest('form')!

describe('HouseholdPage (US-02)', () => {
  it('shows "Nhập tên nhà." and sends nothing when the household name is empty', async () => {
    const calls = fakeFetch({})
    render(<HouseholdPage onEnter={vi.fn()} />)
    const create = within(form('Tạo nhà mới'))
    await userEvent.type(create.getByLabelText('Tên của bạn'), 'Lan')
    await userEvent.click(create.getByRole('button', { name: 'Tạo nhà' }))
    expect(create.getByRole('alert')).toHaveTextContent('Nhập tên nhà.')
    expect(calls).toEqual([])
  })

  it('creates a household with trimmed names and enters it', async () => {
    const household = { id: 1, name: 'Phòng 302', inviteCode: 'G8EKVEXZ', createdAt: '', members: [{ id: 5, name: 'Lan', householdId: 1 }] }
    const calls = fakeFetch({ 'POST /api/households': { status: 201, body: { household, member: household.members[0] } } })
    const onEnter = vi.fn()
    render(<HouseholdPage onEnter={onEnter} />)
    const create = within(form('Tạo nhà mới'))
    await userEvent.type(create.getByLabelText('Tên nhà'), '  Phòng 302 ')
    await userEvent.type(create.getByLabelText('Tên của bạn'), ' Lan')
    await userEvent.click(create.getByRole('button', { name: 'Tạo nhà' }))
    expect(calls).toEqual([{ method: 'POST', url: '/api/households', body: { name: 'Phòng 302', memberName: 'Lan' } }])
    expect(onEnter).toHaveBeenCalledWith(household, household.members[0])
  })

  it('shows the server error for a wrong invite code and stays on the page', async () => {
    fakeFetch({ 'POST /api/households/join': { status: 404, body: { error: 'Mã mời không đúng.' } } })
    const onEnter = vi.fn()
    render(<HouseholdPage onEnter={onEnter} />)
    const joinForm = within(form('Vào nhà bằng mã mời'))
    await userEvent.type(joinForm.getByLabelText('Mã mời'), 'wrong123')
    await userEvent.type(joinForm.getByLabelText('Tên của bạn'), 'Minh')
    await userEvent.click(joinForm.getByRole('button', { name: 'Vào nhà' }))
    expect(await joinForm.findByRole('alert')).toHaveTextContent('Mã mời không đúng.')
    expect(onEnter).not.toHaveBeenCalled()
  })
})
