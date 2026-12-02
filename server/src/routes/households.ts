import { randomInt } from 'node:crypto'
import { Prisma, type PrismaClient } from '@prisma/client'
import { Router, type Response } from 'express'
import type { ZodType } from 'zod'
import {
  createHouseholdInput,
  INVITE_CODE_ALPHABET,
  INVITE_CODE_LENGTH,
  joinHouseholdInput,
  MAX_MEMBERS,
} from '../schemas/household.js'
import { computeBalances } from '../services/balances.js'

const NOT_FOUND = 'Không tìm thấy nhà.'
const membersInOrder = { members: { orderBy: { id: 'asc' as const } } }

function newInviteCode(): string {
  let code = ''
  for (let i = 0; i < INVITE_CODE_LENGTH; i++) code += INVITE_CODE_ALPHABET[randomInt(INVITE_CODE_ALPHABET.length)]
  return code
}

function parse<T>(schema: ZodType<T>, body: unknown, response: Response): T | null {
  const result = schema.safeParse(body)
  if (!result.success) {
    response.status(400).json({ error: result.error.issues[0].message })
    return null
  }
  return result.data
}

export function createHouseholdsRouter(prisma: PrismaClient) {
  const router = Router()

  // US-02 AC1: create a household; the creator becomes the first member.
  router.post('/', async (request, response) => {
    const input = parse(createHouseholdInput, request.body, response)
    if (!input) return
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const household = await prisma.household.create({
          data: { name: input.name, inviteCode: newInviteCode(), members: { create: { name: input.memberName } } },
          include: membersInOrder,
        })
        response.status(201).json({ household, member: household.members[0] })
        return
      } catch (error) {
        // P2002 = invite code collision (unique index); try another code.
        if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')) throw error
      }
    }
    throw new Error('Could not generate a unique invite code')
  })

  // US-02 AC2/AC3: join with an invite code, unless the household is full.
  router.post('/join', async (request, response) => {
    const input = parse(joinHouseholdInput, request.body, response)
    if (!input) return
    const result = await prisma.$transaction(async (tx) => {
      const household = await tx.household.findUnique({
        where: { inviteCode: input.inviteCode },
        include: { _count: { select: { members: true } } },
      })
      if (!household) return { status: 404, error: 'Mã mời không đúng.' } as const
      if (household._count.members >= MAX_MEMBERS) return { status: 409, error: 'Nhà đã đủ người.' } as const
      const member = await tx.member.create({ data: { name: input.memberName, householdId: household.id } })
      const full = await tx.household.findUniqueOrThrow({ where: { id: household.id }, include: membersInOrder })
      return { status: 201, household: full, member } as const
    })
    if ('error' in result) {
      response.status(result.status).json({ error: result.error })
      return
    }
    response.status(201).json({ household: result.household, member: result.member })
  })

  router.get('/:id', async (request, response) => {
    const id = Number(request.params.id)
    const household = Number.isSafeInteger(id) && id > 0
      ? await prisma.household.findUnique({ where: { id }, include: membersInOrder })
      : null
    if (!household) {
      response.status(404).json({ error: NOT_FOUND })
      return
    }
    response.json(household)
  })

  // US-04: every member's balance in this household (members in id order).
  router.get('/:id/balances', async (request, response) => {
    const id = Number(request.params.id)
    const household = Number.isSafeInteger(id) && id > 0
      ? await prisma.household.findUnique({
          where: { id },
          include: {
            ...membersInOrder,
            expenses: { select: { payerId: true, amount: true, shares: { select: { memberId: true, amount: true } } } },
          },
        })
      : null
    if (!household) {
      response.status(404).json({ error: NOT_FOUND })
      return
    }
    response.json(computeBalances(household.members, household.expenses))
  })

  return router
}
