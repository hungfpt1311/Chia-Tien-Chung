import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { send, startTestServer, type TestServer } from './test-server.js'

let t: TestServer
before(async () => { t = await startTestServer() })
after(async () => { await t.close() })

async function create(name = 'Phòng 302', memberName = 'Lan') {
  const response = await send('POST', `${t.api}/households`, { name, memberName })
  assert.equal(response.status, 201)
  return response.json()
}

test('US-02 AC1: creating a household returns an 8-char invite code and the creator as first member', async () => {
  const { household, member } = await create('  Phòng 302 ', ' Lan ')
  assert.equal(household.name, 'Phòng 302')
  assert.match(household.inviteCode, /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/)
  assert.deepEqual(household.members.map((m: { name: string }) => m.name), ['Lan'])
  assert.equal(member.name, 'Lan')
  assert.equal(member.householdId, household.id)

  const fetched = await fetch(`${t.api}/households/${household.id}`)
  assert.equal(fetched.status, 200)
  assert.equal((await fetched.json()).inviteCode, household.inviteCode)
})

test('US-02: invalid create/join input returns 400 { error }', async () => {
  for (const body of [null, { name: '', memberName: 'Lan' }, { name: 'P', memberName: '  ' }, { name: 'a'.repeat(61), memberName: 'Lan' }]) {
    const response = await send('POST', `${t.api}/households`, body)
    assert.equal(response.status, 400, JSON.stringify(body))
    assert.equal(typeof (await response.json()).error, 'string')
  }
  const join = await send('POST', `${t.api}/households/join`, { inviteCode: '', memberName: 'Minh' })
  assert.equal(join.status, 400)
})

test('US-02 AC2: the right code adds the member; a wrong code is rejected and members stay the same', async () => {
  const { household } = await create()
  const joined = await send('POST', `${t.api}/households/join`, {
    inviteCode: ` ${household.inviteCode.toLowerCase()} `,
    memberName: 'Minh',
  })
  assert.equal(joined.status, 201)
  const body = await joined.json()
  assert.equal(body.member.name, 'Minh')
  assert.deepEqual(body.household.members.map((m: { name: string }) => m.name), ['Lan', 'Minh'])

  const wrong = await send('POST', `${t.api}/households/join`, { inviteCode: 'WRONG123', memberName: 'Hà' })
  assert.equal(wrong.status, 404)
  assert.equal((await wrong.json()).error, 'Mã mời không đúng.')
  assert.equal(await t.prisma.member.count({ where: { householdId: household.id } }), 2)
})

test('US-02 AC3: a household with 8 members rejects the 9th', async () => {
  const { household } = await create('Nhà đông', 'P1')
  for (let i = 2; i <= 8; i++) {
    const response = await send('POST', `${t.api}/households/join`, { inviteCode: household.inviteCode, memberName: `P${i}` })
    assert.equal(response.status, 201)
  }
  const ninth = await send('POST', `${t.api}/households/join`, { inviteCode: household.inviteCode, memberName: 'P9' })
  assert.equal(ninth.status, 409)
  assert.equal((await ninth.json()).error, 'Nhà đã đủ người.')
  assert.equal(await t.prisma.member.count({ where: { householdId: household.id } }), 8)
})

test('US-02: unknown household id returns 404', async () => {
  for (const id of ['999999', 'abc']) {
    const response = await fetch(`${t.api}/households/${id}`)
    assert.equal(response.status, 404)
    assert.equal(typeof (await response.json()).error, 'string')
  }
})
