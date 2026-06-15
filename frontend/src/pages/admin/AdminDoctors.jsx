import React, { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../../lib/api.js'
import AdminUserEditForm from './AdminUserEditForm.jsx'

export default function AdminDoctors() {
  const [doctors, setDoctors] = useState([])
  const [err, setErr] = useState('')
  const [editingUserId, setEditingUserId] = useState(null)
  const [form, setForm] = useState({
    email: '',
    password: 'password123',
    displayName: '',
    specialty: 'General',
    yearsExperience: 0,
    presence: 'OFFLINE',
  })

  const load = useCallback(async () => {
    const data = await apiFetch('/admin/doctors')
    setDoctors(data.doctors ?? [])
  }, [])

  useEffect(() => {
    load().catch((e) => setErr(e instanceof Error ? e.message : 'Load failed'))
  }, [load])

  const createDoctor = async (e) => {
    e.preventDefault()
    setErr('')
    try {
      await apiFetch('/admin/doctors', {
        method: 'POST',
        json: {
          ...form,
          yearsExperience: Number(form.yearsExperience),
        },
      })
      setForm({
        email: '',
        password: 'password123',
        displayName: '',
        specialty: 'General',
        yearsExperience: 0,
        presence: 'OFFLINE',
      })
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
      <h1 style={{ marginTop: 0 }}>Doctors</h1>

      {editingUserId && (
        <AdminUserEditForm
          userId={editingUserId}
          onSaved={handleEditSaved}
          onCancel={() => setEditingUserId(null)}
        />
      )}

      <form onSubmit={createDoctor} className="admin-form">
        <h2 className="admin-form-title">Add doctor</h2>
        <div className="admin-form-grid">
          <div className="admin-field">
            <label htmlFor="doctor-email">Email</label>
            <input
              id="doctor-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="doctor-name">Display name</label>
            <input
              id="doctor-name"
              required
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="doctor-password">Password</label>
            <input
              id="doctor-password"
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="doctor-specialty">Specialty</label>
            <input
              id="doctor-specialty"
              required
              value={form.specialty}
              onChange={(e) => setForm({ ...form, specialty: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="doctor-years">Years of experience</label>
            <input
              id="doctor-years"
              type="number"
              min={0}
              value={form.yearsExperience}
              onChange={(e) => setForm({ ...form, yearsExperience: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="doctor-presence">Presence</label>
            <select
              id="doctor-presence"
              value={form.presence}
              onChange={(e) => setForm({ ...form, presence: e.target.value })}
            >
              {['ONLINE', 'OFFLINE', 'BUSY'].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="admin-form-actions">
            <button type="submit" className="btn btn-primary">
              Create doctor
            </button>
            {err && <p style={{ color: 'crimson', margin: 0 }}>{err}</p>}
          </div>
        </div>
      </form>

      <table className="data-table" style={{ width: '100%', background: '#fff', borderRadius: '8px' }}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Specialty</th>
            <th>Experience</th>
            <th>Presence</th>
            <th>Verified</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {doctors.map((d) => (
            <tr key={d.id} className={editingUserId === d.user.id ? 'data-table-row--active' : undefined}>
              <td>{d.user.displayName || '—'}</td>
              <td>{d.user.email}</td>
              <td>{d.specialty}</td>
              <td>{d.yearsExperience} yrs</td>
              <td>{d.presence}</td>
              <td>{d.user.verified ? 'Yes' : 'No'}</td>
              <td>
                <button type="button" className="btn btn-outline" onClick={() => setEditingUserId(d.user.id)}>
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
