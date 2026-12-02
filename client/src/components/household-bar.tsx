import type { Household } from '../api/households.ts'

type Props = { household: Household; memberId: number; onLeave: () => void }

// US-02: shows which household this browser is in, the invite code to share, and the members.
export default function HouseholdBar({ household, memberId, onLeave }: Props) {
  return (
    <section className="card household-bar">
      <div className="list-head">
        <h2>{household.name}</h2>
        <span>
          Mã mời: <strong className="invite-code">{household.inviteCode}</strong>
        </span>
      </div>
      <p className="muted">
        Thành viên ({household.members.length}/8):{' '}
        {household.members.map((m) => (m.id === memberId ? `${m.name} (bạn)` : m.name)).join(', ')}
      </p>
      <div className="actions">
        <button type="button" onClick={onLeave}>Rời nhà trên máy này</button>
      </div>
    </section>
  )
}
