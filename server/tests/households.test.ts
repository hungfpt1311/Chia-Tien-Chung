// US-02 API tests.
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createTestApp, type TestApp } from './helpers/test-app.js'

let t: TestApp
beforeAll(async () => { t = await createTestApp() })
afterAll(async () => { await t.cleanup() })

async function create(name = 'Phòng 302', memberName = 'Lan') {
  const response = await request(t.app).post('/api/households').send({ name, memberName })
  expect(response.status).toBe(201)
  return response.body
}
const join = (inviteCode: string, memberName: string) =>
  request(t.app).post('/api/households/join').send({ inviteCode, memberName })

describe('/api/households (US-02)', () => {
  it('AC1: creating a household returns an 8-char invite code and the creator as first member', async () => {
    const { household, member } = await create('  Phòng 302 ', ' Lan ')
    expect(household.name).toBe('Phòng 302')
    expect(household.inviteCode).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/)
    expect(household.members.map((m: { name: string }) => m.name)).toEqual(['Lan'])
    expect(member).toMatchObject({ name: 'Lan', householdId: household.id })

    const fetched = await request(t.app).get(`/api/households/${household.id}`)
    expect(fetched.status).toBe(200)
    expect(fetched.body.inviteCode).toBe(household.inviteCode)
  })

  it('invalid create/join input returns 400 { error }', async () => {
    for (const body of [null, { name: '', memberName: 'Lan' }, { name: 'P', memberName: '  ' }, { name: 'a'.repeat(61), memberName: 'Lan' }]) {
      const response = await request(t.app).post('/api/households').type('json').send(JSON.stringify(body))
      expect(response.status, JSON.stringify(body)).toBe(400)
      expect(typeof response.body.error).toBe('string')
    }
    expect((await join('', 'Minh')).status).toBe(400)
    const extra = await request(t.app).post('/api/households').send({ name: 'P', memberName: 'Lan', role: 'admin' })
    expect(extra.body).toEqual({ error: 'Trường không được hỗ trợ: role.' })
  })

  it('AC2: the right code adds the member; a wrong code is rejected and members stay the same', async () => {
    const { household } = await create()
    const joined = await join(` ${household.inviteCode.toLowerCase()} `, 'Minh')
    expect(joined.status).toBe(201)
    expect(joined.body.member.name).toBe('Minh')
    expect(joined.body.household.members.map((m: { name: string }) => m.name)).toEqual(['Lan', 'Minh'])

    const wrong = await join('WRONG123', 'Hà')
    expect(wrong.status).toBe(404)
    expect(wrong.body.error).toBe('Mã mời không đúng.')
    expect(await t.prisma.member.count({ where: { householdId: household.id } })).toBe(2)
  })

  it('AC3: a household with 8 members rejects the 9th', async () => {
    const { household } = await create('Nhà đông', 'P1')
    for (let i = 2; i <= 8; i++) expect((await join(household.inviteCode, `P${i}`)).status).toBe(201)
    const ninth = await join(household.inviteCode, 'P9')
    expect(ninth.status).toBe(409)
    expect(ninth.body.error).toBe('Nhà đã đủ người.')
    expect(await t.prisma.member.count({ where: { householdId: household.id } })).toBe(8)
  })

  it('unknown household id returns 404', async () => {
    for (const id of ['999999', 'abc']) {
      const response = await request(t.app).get(`/api/households/${id}`)
      expect(response.status).toBe(404)
      expect(response.body.error).toBe('Không tìm thấy nhà.')
    }
  })
})
