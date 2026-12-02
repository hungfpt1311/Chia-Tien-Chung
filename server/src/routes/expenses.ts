import type { PrismaClient } from '@prisma/client'
import { Router, type Response } from 'express'
import { expenseInput, type ExpenseInput } from '../schemas/expense.js'

const NOT_FOUND = 'Không tìm thấy khoản chi.'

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

export function createExpensesRouter(prisma: PrismaClient) {
  const router = Router()

  router.get('/', async (_request, response) => {
    const expenses = await prisma.expense.findMany({
      orderBy: [{ paidAt: 'desc' }, { id: 'desc' }],
    })
    response.json(expenses)
  })

  router.get('/:id', async (request, response) => {
    const id = readId(request.params.id, response)
    if (id === null) return
    const expense = await prisma.expense.findUnique({ where: { id } })
    if (!expense) {
      response.status(404).json({ error: NOT_FOUND })
      return
    }
    response.json(expense)
  })

  router.post('/', async (request, response) => {
    const data = readInput(request.body, response)
    if (!data) return
    const expense = await prisma.expense.create({ data })
    response.status(201).json(expense)
  })

  router.put('/:id', async (request, response) => {
    const id = readId(request.params.id, response)
    if (id === null) return
    const data = readInput(request.body, response)
    if (!data) return
    const expense = await prisma.expense.update({ where: { id }, data }) // P2025 -> 404 in app.ts
    response.json(expense)
  })

  router.delete('/:id', async (request, response) => {
    const id = readId(request.params.id, response)
    if (id === null) return
    await prisma.expense.delete({ where: { id } }) // P2025 -> 404 in app.ts
    response.status(204).end()
  })

  return router
}
