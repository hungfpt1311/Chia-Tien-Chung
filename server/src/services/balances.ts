// US-04: balance = what a member paid − what they owe (their shares). Pure function, no DB.
export type BalanceRow = { memberId: number; name: string; balance: number }

type MemberInput = { id: number; name: string }
type ExpenseInput = { payerId: number | null; amount: number; shares: { memberId: number; amount: number }[] }

export function computeBalances(members: MemberInput[], expenses: ExpenseInput[]): BalanceRow[] {
  const balance = new Map(members.map((m) => [m.id, 0]))
  const add = (memberId: number, amount: number) => {
    if (balance.has(memberId)) balance.set(memberId, balance.get(memberId)! + amount)
  }
  for (const expense of expenses) {
    if (expense.payerId !== null) add(expense.payerId, expense.amount)
    for (const share of expense.shares) add(share.memberId, -share.amount)
  }
  return members.map((m) => ({ memberId: m.id, name: m.name, balance: balance.get(m.id)! }))
}
