import React, { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../../lib/api.js'

export default function AdminDoctors() {
  const [doctors, setDoctors] = useState([])
  const [err, setErr] = useState('')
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

  const updateDoctor = async (id, patch) => {
    try {
      await apiFetch(`/admin/doctors/${id}`, { method: 'PATCH', json: patch })
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Update failed')
    }
  }

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Doctors</h1>

      <form
        onSubmit={createDoctor}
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
        <h2 style={{ gridColumn: '1 / -1', margin: 0, fontSize: '1.1rem' }}>Add doctor</h2>
        <input placeholder="Email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input placeholder="Display name" required value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
        <input placeholder="Password" required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <input placeholder="Specialty" required value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} />
        <input
          type="number"
          min={0}
          placeholder="Years"
          value={form.yearsExperience}
          onChange={(e) => setForm({ ...form, yearsExperience: e.target.value })}
        />
        <select value={form.presence} onChange={(e) => setForm({ ...form, presence: e.target.value })}>
          {['ONLINE', 'OFFLINE', 'BUSY'].map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <button type="submit" className="btn btn-primary">
          Create doctor
        </button>
        {err && <p style={{ gridColumn: '1 / -1', color: 'crimson', margin: 0 }}>{err}</p>}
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
          </tr>
        </thead>
        <tbody>
          {doctors.map((d) => (
            <tr key={d.id}>
              <td>{d.user.displayName || '—'}</td>
              <td>{d.user.email}</td>
              <td>
                <input
                  defaultValue={d.specialty}
                  onBlur={(e) => {
                    if (e.target.value !== d.specialty) updateDoctor(d.id, { specialty: e.target.value })
                  }}
                  style={{ width: '120px' }}
                />
              </td>
              <td>{d.yearsExperience} yrs</td>
              <td>
                <select
                  value={d.presence}
                  onChange={(e) => updateDoctor(d.id, { presence: e.target.value })}
                >
                  {['ONLINE', 'OFFLINE', 'BUSY'].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </td>
              <td>{d.user.verified ? 'Yes' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
