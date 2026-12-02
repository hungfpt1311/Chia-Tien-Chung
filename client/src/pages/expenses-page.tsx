import { useEffect, useState, type SyntheticEvent } from 'react'
import { expensesApi, type Expense, type ExpenseInput } from '../api/expenses.ts'

type FormState = { description: string; amount: string; payerName: string; paidAt: string }

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })

function today(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-')
  return `${day}/${month}/${year}`
}

const emptyForm = (): FormState => ({ description: '', amount: '', payerName: '', paidAt: today() })

// Same rules as server/src/schemas/expense.ts, so obvious mistakes never reach the API (US-01 AC2).
function validate(form: FormState): string | null {
  const description = form.description.trim()
  if (!description) return 'Nhập nội dung khoản chi.'
  if (description.length > 80) return 'Nội dung tối đa 80 ký tự.'
  if (!/^\d+$/.test(form.amount.trim())) return 'Số tiền phải là số nguyên (VND).'
  const amount = Number(form.amount)
  if (amount < 1000) return 'Số tiền tối thiểu là 1.000đ.'
  if (amount > 100_000_000) return 'Số tiền tối đa là 100.000.000đ.'
  const payer = form.payerName.trim()
  if (!payer) return 'Nhập tên người trả.'
  if (payer.length > 40) return 'Tên người trả tối đa 40 ký tự.'
  if (!form.paidAt) return 'Chọn ngày chi.'
  if (form.paidAt > today()) return 'Ngày chi không được ở tương lai.'
  return null
}

function toInput(form: FormState): ExpenseInput {
  return {
    description: form.description.trim(),
    amount: Number(form.amount),
    payerName: form.payerName.trim(),
    paidAt: form.paidAt,
  }
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function reload(signal?: AbortSignal) {
    try {
      setExpenses(await expensesApi.list(signal))
      setLoadError(null)
    } catch (error) {
      if (!signal?.aborted) setLoadError((error as Error).message)
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    void reload(controller.signal)
    return () => controller.abort()
  }, [])

  function update(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
    setFormError(null)
  }

  function startEdit(expense: Expense) {
    setEditingId(expense.id)
    setForm({
      description: expense.description,
      amount: String(expense.amount),
      payerName: expense.payerName,
      paidAt: expense.paidAt,
    })
    setFormError(null)
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(emptyForm())
    setFormError(null)
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = validate(form)
    if (problem) {
      setFormError(problem)
      return
    }
    setSaving(true)
    try {
      if (editingId === null) await expensesApi.create(toInput(form))
      else await expensesApi.update(editingId, toInput(form))
      cancelEdit()
      await reload()
    } catch (error) {
      setFormError((error as Error).message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(expense: Expense) {
    if (!window.confirm(`Xóa khoản chi "${expense.description}" (${money.format(expense.amount)})?`)) return
    try {
      await expensesApi.remove(expense.id)
      if (editingId === expense.id) cancelEdit()
      await reload()
    } catch (error) {
      setLoadError((error as Error).message)
    }
  }

  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0)

  return (
    <main className="page">
      <header>
        <h1>Tiền Chung</h1>
        <p className="muted">Ghi lại các khoản chi chung của cả phòng.</p>
      </header>

      <form className="card form" onSubmit={handleSubmit} noValidate>
        <h2>{editingId === null ? 'Thêm khoản chi' : 'Sửa khoản chi'}</h2>
        <label>
          Nội dung
          <input
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            placeholder="VD: Đi chợ"
          />
        </label>
        <div className="row">
          <label>
            Số tiền (VND)
            <input
              inputMode="numeric"
              value={form.amount}
              onChange={(event) => update('amount', event.target.value)}
              placeholder="230000"
            />
          </label>
          <label>
            Người trả
            <input
              value={form.payerName}
              onChange={(event) => update('payerName', event.target.value)}
              placeholder="VD: Lan"
            />
          </label>
          <label>
            Ngày chi
            <input type="date" max={today()} value={form.paidAt} onChange={(event) => update('paidAt', event.target.value)} />
          </label>
        </div>
        {formError && (
          <p className="error" role="alert">
            {formError}
          </p>
        )}
        <div className="actions">
          <button type="submit" className="primary" disabled={saving}>
            {saving ? 'Đang lưu…' : 'Lưu'}
          </button>
          {editingId !== null && (
            <button type="button" onClick={cancelEdit}>
              Hủy
            </button>
          )}
        </div>
      </form>

      <section className="card">
        <div className="list-head">
          <h2>Khoản chi ({expenses.length})</h2>
          <strong>Tổng: {money.format(total)}</strong>
        </div>
        {loadError && (
          <p className="error" role="alert">
            {loadError}
          </p>
        )}
        {loading ? (
          <p className="muted">Đang tải…</p>
        ) : expenses.length === 0 ? (
          <p className="muted">Chưa có khoản chi nào.</p>
        ) : (
          <ul className="expenses">
            {expenses.map((expense) => (
              <li key={expense.id} className={expense.id === editingId ? 'editing' : undefined}>
                <div className="info">
                  <span className="description">{expense.description}</span>
                  <span className="muted">
                    {expense.payerName} trả · {formatDate(expense.paidAt)}
                  </span>
                </div>
                <span className="amount">{money.format(expense.amount)}</span>
                <div className="actions">
                  <button type="button" onClick={() => startEdit(expense)}>
                    Sửa
                  </button>
                  <button type="button" className="danger" onClick={() => handleDelete(expense)}>
                    Xóa
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
