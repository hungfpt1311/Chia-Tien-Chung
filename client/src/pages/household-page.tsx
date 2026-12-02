import { useState, type SyntheticEvent } from 'react'
import { householdsApi, type Household, type Member } from '../api/households.ts'

type Props = { onEnter: (household: Household, member: Member) => void }

// US-02: first screen when this browser is not in a household yet.
export default function HouseholdPage({ onEnter }: Props) {
  const [houseName, setHouseName] = useState('')
  const [creatorName, setCreatorName] = useState('')
  const [createError, setCreateError] = useState<string | null>(null)
  const [inviteCode, setInviteCode] = useState('')
  const [joinerName, setJoinerName] = useState('')
  const [joinError, setJoinError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleCreate(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!houseName.trim()) return setCreateError('Nhập tên nhà.')
    if (!creatorName.trim()) return setCreateError('Nhập tên của bạn.')
    setBusy(true)
    try {
      const { household, member } = await householdsApi.create(houseName.trim(), creatorName.trim())
      onEnter(household, member)
    } catch (error) {
      setCreateError((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function handleJoin(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!inviteCode.trim()) return setJoinError('Nhập mã mời.')
    if (!joinerName.trim()) return setJoinError('Nhập tên của bạn.')
    setBusy(true)
    try {
      const { household, member } = await householdsApi.join(inviteCode.trim(), joinerName.trim())
      onEnter(household, member)
    } catch (error) {
      setJoinError((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="page">
      <header>
        <h1>Tiền Chung</h1>
        <p className="muted">Tạo nhà cho phòng của bạn, hoặc vào nhà bằng mã mời của bạn cùng phòng.</p>
      </header>

      <form className="card form" onSubmit={handleCreate} noValidate>
        <h2>Tạo nhà mới</h2>
        <label>
          Tên nhà
          <input value={houseName} onChange={(e) => { setHouseName(e.target.value); setCreateError(null) }} placeholder="VD: Phòng 302" />
        </label>
        <label>
          Tên của bạn
          <input value={creatorName} onChange={(e) => { setCreatorName(e.target.value); setCreateError(null) }} placeholder="VD: Lan" />
        </label>
        {createError && <p className="error" role="alert">{createError}</p>}
        <div className="actions">
          <button type="submit" className="primary" disabled={busy}>Tạo nhà</button>
        </div>
      </form>

      <form className="card form" onSubmit={handleJoin} noValidate>
        <h2>Vào nhà bằng mã mời</h2>
        <label>
          Mã mời
          <input
            value={inviteCode}
            onChange={(e) => { setInviteCode(e.target.value.toUpperCase()); setJoinError(null) }}
            placeholder="VD: K7M2Q9XA"
            maxLength={8}
            autoCapitalize="characters"
          />
        </label>
        <label>
          Tên của bạn
          <input value={joinerName} onChange={(e) => { setJoinerName(e.target.value); setJoinError(null) }} placeholder="VD: Minh" />
        </label>
        {joinError && <p className="error" role="alert">{joinError}</p>}
        <div className="actions">
          <button type="submit" className="primary" disabled={busy}>Vào nhà</button>
        </div>
      </form>
    </main>
  )
}
