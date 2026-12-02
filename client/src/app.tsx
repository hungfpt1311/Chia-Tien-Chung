import { useEffect, useState } from 'react'
import { householdsApi, session, type Household } from './api/households.ts'
import BalancesCard from './components/balances-card.tsx'
import HouseholdBar from './components/household-bar.tsx'
import ExpensesPage from './pages/expenses-page.tsx'
import HouseholdPage from './pages/household-page.tsx'

// Shows the household screen until this browser has joined a household (US-02).
export default function App() {
  const [current, setCurrent] = useState(session.load)
  const [household, setHousehold] = useState<Household | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [expensesVersion, setExpensesVersion] = useState(0) // US-04: bump to reload balances

  useEffect(() => {
    if (!current) return
    const stored = current
    let cancelled = false
    const load = () =>
      householdsApi
        .get(stored.householdId)
        .then((value) => {
          if (cancelled) return
          if (!value.members.some((m) => m.id === stored.memberId)) throw Object.assign(new Error(), { status: 404 })
          setHousehold(value)
        })
        .catch((reason: Error & { status?: number }) => {
          if (cancelled) return
          if (reason.status === 404) {
            session.clear()
            setCurrent(null)
          } else setError(reason.message)
        })
    void load()
    // Review fix: refresh the member list when the user comes back to the tab, so new members show up.
    window.addEventListener('focus', load)
    return () => {
      cancelled = true
      window.removeEventListener('focus', load)
    }
  }, [current])

  function leave() {
    session.clear()
    setCurrent(null)
    setHousehold(null)
  }

  if (!current) {
    return (
      <HouseholdPage
        onEnter={(value, member) => {
          session.save({ householdId: value.id, memberId: member.id })
          setHousehold(value)
          setCurrent({ householdId: value.id, memberId: member.id })
        }}
      />
    )
  }
  if (!household) return <main className="page"><p className={error ? 'error' : 'muted'}>{error ?? 'Đang tải…'}</p></main>

  return (
    <>
      <div className="page page-top">
        <HouseholdBar household={household} memberId={current.memberId} onLeave={leave} />
      </div>
      <ExpensesPage
        household={household}
        memberId={current.memberId}
        onExpensesChange={() => setExpensesVersion((v) => v + 1)}
      />
      <div className="page page-bottom">
        <BalancesCard householdId={household.id} memberId={current.memberId} refreshKey={expensesVersion} />
      </div>
    </>
  )
}
