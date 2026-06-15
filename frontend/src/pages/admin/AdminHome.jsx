import React, { useEffect, useState } from 'react'
import { apiFetch } from '../../lib/api.js'

function StatCard({ label, value }) {
  return (
    <div
      style={{
        background: '#fff',
        borderRadius: '8px',
        padding: '1.25rem',
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        minWidth: '140px',
      }}
    >
      <div style={{ fontSize: '0.85rem', color: '#666' }}>{label}</div>
      <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '6px' }}>{value}</div>
    </div>
  )
}

export default function AdminHome() {
  const [stats, setStats] = useState(null)
  const [events, setEvents] = useState([])
  const [err, setErr] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        const [s, a] = await Promise.all([
          apiFetch('/admin/stats'),
          apiFetch('/admin/audit-events'),
        ])
        setStats(s)
        setEvents(a.events ?? [])
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Failed to load')
      }
    }
    load()
  }, [])

  if (err) return <p style={{ color: 'crimson' }}>{err}</p>
  if (!stats) return <p>Loading overview…</p>

  const roles = stats.usersByRole ?? {}

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Admin overview</h1>
      <p style={{ color: '#666' }}>Manage doctors, donors, donations, zakat campaigns, and aid requests.</p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', margin: '1.5rem 0' }}>
        <StatCard label="Donors" value={roles.DONOR ?? 0} />
        <StatCard label="Patients" value={roles.PATIENT ?? 0} />
        <StatCard label="Doctors" value={stats.doctors ?? 0} />
        <StatCard label="Donation offers" value={stats.donationOffers ?? 0} />
        <StatCard label="Fund contributions" value={stats.fundContributions ?? 0} />
        <StatCard label="Total raised" value={`$${Number(stats.fundRaisedTotal ?? 0).toLocaleString()}`} />
        <StatCard label="Open aid requests" value={stats.openAidRequests ?? 0} />
        <StatCard label="Campaigns" value={stats.campaigns ?? 0} />
      </div>

      <h2>Recent audit log</h2>
      {events.length === 0 ? (
        <p style={{ color: '#888' }}>No audit events yet.</p>
      ) : (
        <table className="data-table" style={{ width: '100%', background: '#fff', borderRadius: '8px' }}>
          <thead>
            <tr>
              <th>When</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Entity</th>
            </tr>
          </thead>
          <tbody>
            {events.map((ev) => (
              <tr key={ev.id}>
                <td>{new Date(ev.createdAt).toLocaleString()}</td>
                <td>{ev.actor?.displayName || ev.actor?.email || '—'}</td>
                <td>{ev.action}</td>
                <td>
                  {ev.entity}
                  {ev.entityId ? ` #${ev.entityId.slice(0, 8)}…` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
