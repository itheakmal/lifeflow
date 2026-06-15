import React, { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../../lib/api.js'

const STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'FUNDED', 'CLOSED']

export default function AdminAid() {
  const [aidRequests, setAidRequests] = useState([])
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    const data = await apiFetch('/admin/aid-requests')
    setAidRequests(data.aidRequests ?? [])
  }, [])

  useEffect(() => {
    load().catch((e) => setErr(e instanceof Error ? e.message : 'Load failed'))
  }, [load])

  const updateStatus = async (id, status) => {
    try {
      await apiFetch(`/admin/aid-requests/${id}`, { method: 'PATCH', json: { status } })
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Update failed')
    }
  }

  if (err) return <p style={{ color: 'crimson' }}>{err}</p>

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Aid requests</h1>
      <p style={{ color: '#666' }}>Review patient aid requests and update funding status.</p>

      <table className="data-table" style={{ width: '100%', background: '#fff', borderRadius: '8px' }}>
        <thead>
          <tr>
            <th>Patient</th>
            <th>Title</th>
            <th>Amount needed</th>
            <th>Status</th>
            <th>Submitted</th>
          </tr>
        </thead>
        <tbody>
          {aidRequests.map((a) => (
            <tr key={a.id}>
              <td>{a.patient?.displayName || a.patient?.email || '—'}</td>
              <td>{a.title}</td>
              <td>{a.amountNeeded != null ? Number(a.amountNeeded).toLocaleString() : '—'}</td>
              <td>
                <select
                  className="admin-select-inline"
                  value={a.status}
                  onChange={(e) => updateStatus(a.id, e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </td>
              <td>{new Date(a.createdAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {aidRequests.length === 0 && <p style={{ color: '#888' }}>No aid requests yet.</p>}
    </div>
  )
}
