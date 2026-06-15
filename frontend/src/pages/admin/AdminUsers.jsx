import React, { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../../lib/api.js'

const ROLES = ['DONOR', 'PATIENT', 'HOSPITAL_LAB']

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [filter, setFilter] = useState('')
  const [err, setErr] = useState('')
  const [form, setForm] = useState({
    email: '',
    password: 'password123',
    displayName: '',
    role: 'DONOR',
  })

  const load = useCallback(async () => {
    const path = filter ? `/admin/users?role=${filter}` : '/admin/users'
    const data = await apiFetch(path)
    setUsers(data.users ?? [])
  }, [filter])

  useEffect(() => {
    load().catch((e) => setErr(e instanceof Error ? e.message : 'Load failed'))
  }, [load])

  const toggleVerify = async (id, verified) => {
    try {
      await apiFetch(`/admin/users/${id}/verify`, { method: 'PATCH', json: { verified: !verified } })
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Update failed')
    }
  }

  const createUser = async (e) => {
    e.preventDefault()
    setErr('')
    try {
      await apiFetch('/admin/users', {
        method: 'POST',
        json: {
          email: form.email,
          password: form.password,
          displayName: form.displayName || undefined,
          role: form.role,
        },
      })
      setForm({ email: '', password: 'password123', displayName: '', role: 'DONOR' })
      await load()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Create failed')
    }
  }

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Users & donors</h1>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', alignItems: 'center' }}>
        <label>
          Filter role{' '}
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All</option>
            {['DONOR', 'PATIENT', 'DOCTOR', 'HOSPITAL_LAB', 'ADMIN'].map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
      </div>

      <form
        onSubmit={createUser}
        style={{
          background: '#fff',
          padding: '1rem',
          borderRadius: '8px',
          marginBottom: '1.5rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          gap: '10px',
          alignItems: 'end',
        }}
      >
        <h2 style={{ gridColumn: '1 / -1', margin: 0, fontSize: '1.1rem' }}>Add user / donor</h2>
        <input placeholder="Email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input placeholder="Display name" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
        <input placeholder="Password" required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <button type="submit" className="btn btn-primary">
          Create
        </button>
        {err && <p style={{ gridColumn: '1 / -1', color: 'crimson', margin: 0 }}>{err}</p>}
      </form>

      <table className="data-table" style={{ width: '100%', background: '#fff', borderRadius: '8px' }}>
        <thead>
          <tr>
            <th>Email</th>
            <th>Name</th>
            <th>Role</th>
            <th>Verified</th>
            <th>Joined</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.email}</td>
              <td>{u.displayName || '—'}</td>
              <td>{u.role}</td>
              <td>{u.verified ? 'Yes' : 'No'}</td>
              <td>{new Date(u.createdAt).toLocaleDateString()}</td>
              <td>
                {u.role !== 'ADMIN' && (
                  <button type="button" className="btn btn-outline" onClick={() => toggleVerify(u.id, u.verified)}>
                    {u.verified ? 'Unverify' : 'Verify'}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
