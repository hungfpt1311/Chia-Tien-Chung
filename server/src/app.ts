import express, { type ErrorRequestHandler } from 'express'
import { Prisma, type PrismaClient } from '@prisma/client'
import { createExpensesRouter } from './routes/expenses.js'
import { createHouseholdsRouter } from './routes/households.js'

const handleError: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error)
    return
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
    response.status(404).json({ error: 'Không tìm thấy khoản chi.' })
    return
  }
  if (error?.type === 'entity.parse.failed') {
    response.status(400).json({ error: 'Dữ liệu gửi lên không phải JSON hợp lệ.' })
    return
  }
  if (error?.type === 'entity.too.large') {
    response.status(413).json({ error: 'Dữ liệu gửi lên quá lớn.' })
    return
  }
  console.error(error)
  response.status(500).json({ error: 'Máy chủ gặp lỗi, vui lòng thử lại.' })
}

export function createApp(prisma: PrismaClient) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '16kb' }))
  app.use('/api/expenses', createExpensesRouter(prisma))
  app.use('/api/households', createHouseholdsRouter(prisma))
  app.use((_request, response) => {
    response.status(404).json({ error: 'Không tìm thấy đường dẫn.' })
  })
  app.use(handleError)
  return app
}
