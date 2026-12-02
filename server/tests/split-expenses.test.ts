import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { send, startTestServer, type TestServer } from './test-server.js'

let t: TestServer
let householdId: number
let ids: Record<string, number>
const day = '2026-12-01'

before(async () => {
  t = await startTestServer()
  const created = await (await send('POST', `${t.api}/households`, { name: 'Phòng 302', memberName: 'Lan' })).json()
  householdId = created.household.id
  for (const name of ['Minh', 'Hà', 'Tú']) {
    await send('POST', `${t.api}/households/join`, { inviteCode: created.household.inviteCode, memberName: name })
  }
  const household = await (await fetch(`${t.api}/households/${householdId}`)).json()
  ids = Object.fromEntries(household.members.map((m: { name: string; id: number }) => [m.name, m.id]))
})
after(async () => { await t.close() })

const expense = (amount: number, payer: string, participants: string[]) => ({
  description: 'Đi chợ',
  amount,
  paidAt: day,
  householdId,
  payerId: ids[payer],
  participantIds: participants.map((name) => ids[name]),
})

test('US-03 AC1: 120.000đ shared by all 4 members is 30.000đ each', async () => {
  const response = await send('POST', `${t.api}/expenses`, expense(120000, 'Lan', ['Lan', 'Minh', 'Hà', 'Tú']))
  assert.equal(response.status, 201)
  const body = await response.json()
  assert.equal(body.payerName, 'Lan')
  assert.deepEqual(body.shares.map((s: { amount: number }) => s.amount), [30000, 30000, 30000, 30000])
})

test('US-03 AC2: 100.000đ shared by 3 is 33.333 / 33.333 / 33.334 with the leftover on the payer', async () => {
  const response = await send('POST', `${t.api}/expenses`, expense(100000, 'Hà', ['Lan', 'Minh', 'Hà']))
  assert.equal(response.status, 201)
  const { id, shares } = await response.json()
  const byMember = Object.fromEntries(shares.map((s: { memberId: number; amount: number }) => [s.memberId, s.amount]))
  assert.deepEqual(byMember, { [ids.Lan]: 33333, [ids.Minh]: 33333, [ids['Hà']]: 33334 })
  assert.equal(shares.reduce((sum: number, s: { amount: number }) => sum + s.amount, 0), 100000)

  // Editing re-splits: now only Lan and Minh share 50.000đ.
  const edited = await send('PUT', `${t.api}/expenses/${id}`, expense(50000, 'Hà', ['Lan', 'Minh']))
  assert.equal(edited.status, 200)
  assert.deepEqual((await edited.json()).shares.map((s: { amount: number }) => s.amount), [25000, 25000])
  assert.equal(await t.prisma.expenseShare.count({ where: { expenseId: id } }), 2)

  assert.equal((await fetch(`${t.api}/expenses/${id}`, { method: 'DELETE' })).status, 204)
  assert.equal(await t.prisma.expenseShare.count({ where: { expenseId: id } }), 0)
})

test('US-03 AC3: no participants is rejected with 400 and nothing is saved', async () => {
  const before = await t.prisma.expense.count()
  const response = await send('POST', `${t.api}/expenses`, expense(90000, 'Lan', []))
  assert.equal(response.status, 400)
  assert.equal((await response.json()).error, 'Chọn ít nhất 1 người cùng chia.')
  assert.equal(await t.prisma.expense.count(), before)
})

test('US-03: members of another household or mixed fields are rejected', async () => {
  const other = await (await send('POST', `${t.api}/households`, { name: 'Nhà khác', memberName: 'Khách' })).json()
  const outsider = { ...expense(30000, 'Lan', ['Lan']), participantIds: [ids.Lan, other.member.id] }
  const response = await send('POST', `${t.api}/expenses`, outsider)
  assert.equal(response.status, 400)
  assert.equal((await response.json()).error, 'Người trả hoặc người cùng chia không thuộc nhà này.')

  const mixed = await send('POST', `${t.api}/expenses`, { ...expense(30000, 'Lan', ['Lan']), payerName: 'Lan' })
  assert.equal(mixed.status, 400)
  const noHousehold = await send('POST', `${t.api}/expenses`, { description: 'x', amount: 5000, paidAt: day, payerName: 'A', participantIds: [1] })
  assert.equal(noHousehold.status, 400)
})

test('US-03: ?householdId= lists only that household and includes shares', async () => {
  await send('POST', `${t.api}/expenses`, { description: 'Không thuộc nhà', amount: 5000, payerName: 'A', paidAt: day })
  const list = await (await fetch(`${t.api}/expenses?householdId=${householdId}`)).json()
  assert.ok(list.length >= 1)
  assert.ok(list.every((e: { householdId: number; shares: unknown[] }) => e.householdId === householdId && e.shares.length > 0))
  assert.deepEqual(await (await fetch(`${t.api}/expenses?householdId=abc`)).json(), [])
})
