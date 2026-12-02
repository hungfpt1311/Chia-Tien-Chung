export type ExpenseInput = {
  description: string
  amount: number
  payerName: string
  paidAt: string // YYYY-MM-DD
}

export type Expense = ExpenseInput & {
  id: number
  createdAt: string
  updatedAt: string
}

const endpoint = '/api/expenses'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, options)
  if (!response.ok) {
    const failure = await response.json().catch(() => null)
    throw new Error(typeof failure?.error === 'string' ? failure.error : 'Không kết nối được tới máy chủ.')
  }
  return response.status === 204 ? (undefined as T) : response.json()
}

function json(method: 'POST' | 'PUT', input: ExpenseInput): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) }
}

export const expensesApi = {
  list: (signal?: AbortSignal) => request<Expense[]>(endpoint, { signal }),
  create: (input: ExpenseInput) => request<Expense>(endpoint, json('POST', input)),
  update: (id: number, input: ExpenseInput) => request<Expense>(`${endpoint}/${id}`, json('PUT', input)),
  remove: (id: number) => request<void>(`${endpoint}/${id}`, { method: 'DELETE' }),
}
