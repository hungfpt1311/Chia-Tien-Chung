import type { PrismaClient } from '@prisma/client'
import { Router, type Response } from 'express'
import { expenseInput, type ExpenseInput } from '../schemas/expense.js'
import { splitEqually, type Share } from '../services/split.js'

const NOT_FOUND = 'Không tìm thấy khoản chi.'
const withShares = { shares: { select: { memberId: true, amount: true }, orderBy: { memberId: 'asc' as const } } }

// Returns the validated body, or sends 400 and returns null.
function readInput(body: unknown, response: Response): ExpenseInput | null {
  const result = expenseInput.safeParse(body)
  if (!result.success) {
    response.status(400).json({ error: result.error.issues[0].message })
    return null
  }
  return result.data
}

// Returns a positive integer id, or sends 404 and returns null.
function readId(raw: string, response: Response): number | null {
  const id = Number(raw)
  if (!Number.isSafeInteger(id) || id < 1) {
    response.status(404).json({ error: NOT_FOUND })
    return null
  }
  return id
}

type Row = {
  description: string
  amount: number
  paidAt: string
  payerName: string
  householdId: number | null
  payerId: number | null
  shares: Share[]
}

// US-03: checks payer and participants belong to the household, then splits the amount.
async function toRow(prisma: PrismaClient, input: ExpenseInput, response: Response): Promise<Row | null> {
  const base = { description: input.description, amount: input.amount, paidAt: input.paidAt }
  if (input.householdId === undefined) {
    return { ...base, payerName: input.payerName!, householdId: null, payerId: null, shares: [] }
  }
  const participantIds = [...new Set(input.participantIds!)]
  const memberIds = [input.payerId!, ...participantIds]
  const members = await prisma.member.findMany({ where: { householdId: input.householdId, id: { in: memberIds } } })
  const payer = members.find((m) => m.id === input.payerId)
  if (!payer || participantIds.some((id) => !members.some((m) => m.id === id))) {
    response.status(400).json({ error: 'Người trả hoặc người cùng chia không thuộc nhà này.' })
    return null
  }
  return {
    ...base,
    payerName: payer.name,
    householdId: input.householdId,
    payerId: payer.id,
    shares: splitEqually(input.amount, participantIds, payer.id),
  }
}

export function createExpensesRouter(prisma: PrismaClient) {
  const router = Router()

  // ?householdId=<id> lists one household's expenses (US-03); without it, all expenses (US-01).
  router.get('/', async (request, response) => {
    const householdId = Number(request.query.householdId)
    const where = request.query.householdId === undefined ? {} : { householdId: Number.isSafeInteger(householdId) ? householdId : -1 }
    const expenses = await prisma.expense.findMany({
      where,
      include: withShares,
      orderBy: [{ paidAt: 'desc' }, { id: 'desc' }],
    })
    response.json(expenses)
  })

  router.get('/:id', async (request, response) => {
    const id = readId(request.params.id, response)
    if (id === null) return
    const expense = await prisma.expense.findUnique({ where: { id }, include: withShares })
    if (!expense) {
      response.status(404).json({ error: NOT_FOUND })
      return
    }
    response.json(expense)
  })

  router.post('/', async (request, response) => {
    const input = readInput(request.body, response)
    if (!input) return
    const row = await toRow(prisma, input, response)
    if (!row) return
    const { shares, ...data } = row
    const expense = await prisma.expense.create({
      data: { ...data, shares: { create: shares } },
      include: withShares,
    })
    response.status(201).json(expense)
  })

  router.put('/:id', async (request, response) => {
    const id = readId(request.params.id, response)
    if (id === null) return
    const input = readInput(request.body, response)
    if (!input) return
    const row = await toRow(prisma, input, response)
    if (!row) return
    const { shares, ...data } = row
    // Replace the old shares in the same transaction; P2025 (missing id) -> 404 in app.ts.
    const expense = await prisma.expense.update({
      where: { id },
      data: { ...data, shares: { deleteMany: {}, create: shares } },
      include: withShares,
    })
    response.json(expense)
  })

  router.delete('/:id', async (request, response) => {
    const id = readId(request.params.id, response)
    if (id === null) return
    await prisma.expense.delete({ where: { id } }) // shares are removed by onDelete: Cascade
    response.status(204).end()
  })

  return router
}
