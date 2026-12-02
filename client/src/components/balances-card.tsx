import { useEffect, useState } from 'react'
import { householdsApi, type Balance } from '../api/households.ts'
import { formatBalance } from '../format.ts'

// refreshKey: anything that changes when the expenses change (the page passes its expense list).
type Props = { householdId: number; memberId: number; refreshKey: unknown }

// US-04: who is owed money (+) and who owes (−). Computed by the server.
export default function BalancesCard({ householdId, memberId, refreshKey }: Props) {
  const [rows, setRows] = useState<Balance[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    householdsApi
      .balances(householdId, controller.signal)
      .then((value) => {
        setRows(value)
        setError(null)
      })
      .catch((reason: Error) => {
        if (!controller.signal.aborted) setError(reason.message)
      })
    return () => controller.abort()
  }, [householdId, refreshKey])

  return (
    <section className="card">
      <h2>Số dư</h2>
      <p className="muted">Dương: được trả lại. Âm: đang nợ.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {rows === null ? (
        !error && <p className="muted">Đang tải…</p>
      ) : (
        <ul className="balances">
          {rows.map((row) => (
            <li key={row.memberId}>
              <span>{row.name}{row.memberId === memberId ? ' (bạn)' : ''}</span>
              <strong className={row.balance > 0 ? 'owed' : row.balance < 0 ? 'owes' : undefined}>
                {formatBalance(row.balance)}
              </strong>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
