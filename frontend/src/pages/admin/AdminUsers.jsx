import React, { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../../lib/api.js'
import AdminUserEditForm from './AdminUserEditForm.jsx'

const ROLES = ['DONOR', 'PATIENT', 'HOSPITAL_LAB']

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [filter, setFilter] = useState('')
  const [err, setErr] = useState('')
  const [editingUserId, setEditingUserId] = useState(null)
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

  const handleEditSaved = async () => {
    setEditingUserId(null)
    await load()
  }

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Users & donors</h1>

      {editingUserId && (
        <AdminUserEditForm
          userId={editingUserId}
          onSaved={handleEditSaved}
          onCancel={() => setEditingUserId(null)}
        />
      )}

      <div className="admin-toolbar">
        <div className="admin-field">
          <label htmlFor="user-role-filter">Filter by role</label>
          <select
            id="user-role-filter"
            className="admin-select-inline"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All roles</option>
            {['DONOR', 'PATIENT', 'DOCTOR', 'HOSPITAL_LAB', 'ADMIN'].map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>

      <form onSubmit={createUser} className="admin-form">
        <h2 className="admin-form-title">Add user / donor</h2>
        <div className="admin-form-grid">
          <div className="admin-field">
            <label htmlFor="user-email">Email</label>
            <input
              id="user-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="user-display-name">Display name</label>
            <input
              id="user-display-name"
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="user-password">Password</label>
            <input
              id="user-password"
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="user-role">Role</label>
            <select id="user-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="admin-form-actions">
            <button type="submit" className="btn btn-primary">
              Create user
            </button>
            {err && <p style={{ color: 'crimson', margin: 0 }}>{err}</p>}
          </div>
        </div>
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
            <tr key={u.id} className={editingUserId === u.id ? 'data-table-row--active' : undefined}>
              <td>{u.email}</td>
              <td>{u.displayName || '—'}</td>
              <td>{u.role}</td>
              <td>{u.verified ? 'Yes' : 'No'}</td>
              <td>{new Date(u.createdAt).toLocaleDateString()}</td>
              <td>
                <button type="button" className="btn btn-outline" onClick={() => setEditingUserId(u.id)}>
                  Edit
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
