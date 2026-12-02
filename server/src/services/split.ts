export type Share = { memberId: number; amount: number }

/**
 * US-03: split a whole-VND amount equally between participants.
 * Every share is floor(amount / n); the leftover (< n đồng) goes to the payer if they share,
 * otherwise to the participant with the smallest id. Shares always add up to `amount`.
 */
export function splitEqually(amount: number, participantIds: number[], payerId: number): Share[] {
  const ids = [...new Set(participantIds)].sort((a, b) => a - b)
  if (ids.length === 0) throw new Error('splitEqually needs at least one participant')
  const base = Math.floor(amount / ids.length)
  const remainder = amount - base * ids.length
  const remainderTo = ids.includes(payerId) ? payerId : ids[0]
  return ids.map((memberId) => ({ memberId, amount: base + (memberId === remainderTo ? remainder : 0) }))
}
