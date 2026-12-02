import { z } from 'zod'
import { strictOptions } from './strict.js'

// No 0/O, 1/I/L so a code read aloud or copied by hand is not mistyped.
export const INVITE_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const INVITE_CODE_LENGTH = 8
export const MAX_MEMBERS = 8

const memberName = z
  .string({ error: 'Nhập tên của bạn.' })
  .trim()
  .min(1, 'Nhập tên của bạn.')
  .max(40, 'Tên tối đa 40 ký tự.')

export const createHouseholdInput = z.strictObject({
  name: z.string({ error: 'Nhập tên nhà.' }).trim().min(1, 'Nhập tên nhà.').max(60, 'Tên nhà tối đa 60 ký tự.'),
  memberName,
}, strictOptions)

export const joinHouseholdInput = z.strictObject({
  inviteCode: z
    .string({ error: 'Nhập mã mời.' })
    .trim()
    .toUpperCase()
    .min(1, 'Nhập mã mời.'),
  memberName,
}, strictOptions)
