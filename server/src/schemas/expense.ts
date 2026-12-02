import { z } from 'zod'
import { strictOptions } from './strict.js'

const MIN_AMOUNT = 1_000
const MAX_AMOUNT = 100_000_000

function todayLocal(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

function isRealDate(value: string): boolean {
  const date = new Date(value + 'T00:00:00Z')
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

// US-01 field rules. Messages are shown to the user as-is.
export const expenseInput = z.strictObject({
  description: z
    .string({ error: 'Nhập nội dung khoản chi.' })
    .trim()
    .min(1, 'Nhập nội dung khoản chi.')
    .max(80, 'Nội dung tối đa 80 ký tự.'),
  amount: z
    .number({ error: 'Số tiền phải là một số.' })
    .int('Số tiền phải là số nguyên (VND).')
    .min(MIN_AMOUNT, 'Số tiền tối thiểu là 1.000đ.')
    .max(MAX_AMOUNT, 'Số tiền tối đa là 100.000.000đ.'),
  // US-01 (no household): payer typed as text.
  payerName: z
    .string({ error: 'Nhập tên người trả.' })
    .trim()
    .min(1, 'Nhập tên người trả.')
    .max(40, 'Tên người trả tối đa 40 ký tự.')
    .optional(),
  // US-03 (in a household): payer and participants are members; these three go together.
  householdId: z.number().int().positive().optional(),
  payerId: z.number({ error: 'Chọn người trả.' }).int().positive().optional(),
  participantIds: z.array(z.number().int().positive()).max(8).optional(),
  paidAt: z
    .string({ error: 'Chọn ngày chi.' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày chi phải có dạng YYYY-MM-DD.')
    .refine(isRealDate, 'Ngày chi không hợp lệ.')
    .refine((value) => value <= todayLocal(), 'Ngày chi không được ở tương lai.'),
}, strictOptions).superRefine((value, ctx) => {
  if (value.householdId === undefined) {
    if (value.payerName === undefined) ctx.addIssue({ code: 'custom', message: 'Nhập tên người trả.' })
    if (value.payerId !== undefined || value.participantIds !== undefined)
      ctx.addIssue({ code: 'custom', message: 'payerId và participantIds chỉ dùng cùng householdId.' })
    return
  }
  if (value.payerName !== undefined)
    ctx.addIssue({ code: 'custom', message: 'Khoản chi trong nhà dùng payerId, không dùng payerName.' })
  if (value.payerId === undefined) ctx.addIssue({ code: 'custom', message: 'Chọn người trả.' })
  if (!value.participantIds?.length) ctx.addIssue({ code: 'custom', message: 'Chọn ít nhất 1 người cùng chia.' })
})

export type ExpenseInput = z.infer<typeof expenseInput>
