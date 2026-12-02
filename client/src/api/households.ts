export type Member = { id: number; name: string; householdId: number }
export type Household = { id: number; name: string; inviteCode: string; createdAt: string; members: Member[] }
export type Session = { householdId: number; memberId: number }
export type Balance = { memberId: number; name: string; balance: number }

const SESSION_KEY = 'tien-chung-session'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, options)
  if (!response.ok) {
    const failure = await response.json().catch(() => null)
    const error = new Error(typeof failure?.error === 'string' ? failure.error : 'Không kết nối được tới máy chủ.')
    Object.assign(error, { status: response.status })
    throw error
  }
  return response.json()
}

function post<T>(path: string, body: unknown) {
  return request<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
}

export const householdsApi = {
  create: (name: string, memberName: string) =>
    post<{ household: Household; member: Member }>('/api/households', { name, memberName }),
  join: (inviteCode: string, memberName: string) =>
    post<{ household: Household; member: Member }>('/api/households/join', { inviteCode, memberName }),
  get: (id: number) => request<Household>(`/api/households/${id}`),
  balances: (id: number, signal?: AbortSignal) => request<Balance[]>(`/api/households/${id}/balances`, { signal }),
}

// No login yet (PRD: Should, after Session 7): this browser remembers which household/member it is.
export const session = {
  load(): Session | null {
    try {
      const value = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null')
      return Number.isInteger(value?.householdId) && Number.isInteger(value?.memberId) ? value : null
    } catch {
      return null
    }
  },
  save: (value: Session) => localStorage.setItem(SESSION_KEY, JSON.stringify(value)),
  clear: () => localStorage.removeItem(SESSION_KEY),
}
