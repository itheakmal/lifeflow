import React, { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../../lib/api.js'

export default function AdminFunding() {
  const [campaigns, setCampaigns] = useState([])
  const [contributions, setContributions] = useState([])
  const [err, setErr] = useState('')
  const [form, setForm] = useState({
    slug: '',
    title: '',
    goalAmount: '',
    currency: 'USD',
  })

  const load = useCallback(async () => {
    const [c, k] = await Promise.all([
      apiFetch('/admin/funding/campaigns'),
      apiFetch('/admin/funding/contributions'),
    ])
    setCampaigns(c.campaigns ?? [])
    setContributions(k.contributions ?? [])
  }, [])

  useEffect(() => {
    load().catch((e) => setErr(e instanceof Error ? e.message : 'Load failed'))
  }, [load])

  const createCampaign = async (e) => {
    e.preventDefault()
    setErr('')
    try {
      await apiFetch('/admin/funding/campaigns', {
        method: 'POST',
        json: {
          slug: form.slug.toLowerCase().replace(/\s+/g, '-'),
          title: form.title,
          goalAmount: Number(form.goalAmount),
          currency: form.currency,
        },
      })
      setForm({ slug: '', title: '', goalAmount: '', currency: 'USD' })
      await load()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Create failed')
    }
  }

  const updateGoal = async (id, goalAmount) => {
    const n = Number(goalAmount)
    if (!n || n <= 0) return
    try {
      await apiFetch(`/admin/funding/campaigns/${id}`, { method: 'PATCH', json: { goalAmount: n } })
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Update failed')
    }
  }

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Zakat & funding</h1>

      <form
        onSubmit={createCampaign}
        style={{
          background: '#fff',
          padding: '1rem',
          borderRadius: '8px',
          marginBottom: '1.5rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
          gap: '10px',
          alignItems: 'end',
        }}
      >
        <h2 style={{ gridColumn: '1 / -1', margin: 0, fontSize: '1.1rem' }}>New campaign</h2>
        <input placeholder="Slug (e.g. zakat-2026)" required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
        <input placeholder="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input placeholder="Goal amount" required type="number" min={1} value={form.goalAmount} onChange={(e) => setForm({ ...form, goalAmount: e.target.value })} />
        <input placeholder="Currency" maxLength={3} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} />
        <button type="submit" className="btn btn-primary">
          Create campaign
        </button>
        {err && <p style={{ gridColumn: '1 / -1', color: 'crimson', margin: 0 }}>{err}</p>}
      </form>

      <h2>Campaigns</h2>
      <table className="data-table" style={{ width: '100%', background: '#fff', borderRadius: '8px', marginBottom: '2rem' }}>
        <thead>
          <tr>
            <th>Title</th>
            <th>Slug</th>
            <th>Raised</th>
            <th>Goal</th>
            <th>Progress</th>
          </tr>
        </thead>
        <tbody>
          {campaigns.map((c) => {
            const raised = Number(c.raisedAmount ?? 0)
            const goal = Number(c.goalAmount)
            const pct = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0
            return (
              <tr key={c.id}>
                <td>{c.title}</td>
                <td>{c.slug}</td>
                <td>
                  {c.currency} {raised.toLocaleString()}
                </td>
                <td>
                  <input
                    type="number"
                    defaultValue={goal}
                    style={{ width: '100px' }}
                    onBlur={(e) => updateGoal(c.id, e.target.value)}
                  />
                </td>
                <td>{pct}%</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <h2>Contributions</h2>
      <table className="data-table" style={{ width: '100%', background: '#fff', borderRadius: '8px' }}>
        <thead>
          <tr>
            <th>Campaign</th>
            <th>Contributor</th>
            <th>Amount</th>
            <th>Status</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {contributions.map((c) => (
            <tr key={c.id}>
              <td>{c.campaign?.title ?? c.campaignId}</td>
              <td>{c.user?.displayName || c.user?.email || 'Anonymous'}</td>
              <td>
                {c.currency} {Number(c.amount).toLocaleString()}
              </td>
              <td>{c.paymentStatus}</td>
              <td>{new Date(c.createdAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
