import React, { useEffect, useState } from 'react'
import { apiFetch } from '../../lib/api.js'
import { useAuth } from '../../context/AuthContext.jsx'

const ALL_ROLES = ['DONOR', 'PATIENT', 'DOCTOR', 'HOSPITAL_LAB', 'ADMIN']
const PRESENCE = ['ONLINE', 'OFFLINE', 'BUSY']

function emptyDoctorFields() {
  return { specialty: 'General', yearsExperience: 0, presence: 'OFFLINE' }
}

export default function AdminUserEditForm({ userId, onSaved, onCancel }) {
  const { user: currentUser } = useAuth()
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [form, setForm] = useState({
    email: '',
    displayName: '',
    password: '',
    role: 'DONOR',
    verified: false,
    doctor: emptyDoctorFields(),
  })

  const isSelf = currentUser?.id === userId

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setErr('')
    apiFetch(`/admin/users/${userId}`)
      .then((data) => {
        if (cancelled) return
        const u = data.user
        setForm({
          email: u.email ?? '',
          displayName: u.displayName ?? '',
          password: '',
          role: u.role ?? 'DONOR',
          verified: !!u.verified,
          doctor: u.doctorProfile
            ? {
                specialty: u.doctorProfile.specialty ?? 'General',
                yearsExperience: u.doctorProfile.yearsExperience ?? 0,
                presence: u.doctorProfile.presence ?? 'OFFLINE',
              }
            : emptyDoctorFields(),
        })
      })
      .catch((e) => {
        if (!cancelled) setErr(e instanceof Error ? e.message : 'Failed to load user')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErr('')
    try {
      const payload = {
        email: form.email,
        displayName: form.displayName.trim() || null,
        verified: form.verified,
        role: form.role,
      }
      if (form.password.trim()) payload.password = form.password
      if (form.role === 'DOCTOR') {
        payload.doctor = {
          specialty: form.doctor.specialty,
          yearsExperience: Number(form.doctor.yearsExperience),
          presence: form.doctor.presence,
        }
      }
      await apiFetch(`/admin/users/${userId}`, { method: 'PATCH', json: payload })
      onSaved?.()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Update failed')
    }
  }

  if (loading) {
    return (
      <div className="admin-form admin-form--edit">
        <p style={{ margin: 0 }}>Loading user…</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="admin-form admin-form--edit">
      <div className="admin-form-header">
        <h2 className="admin-form-title">Edit user</h2>
        <button type="button" className="btn btn-outline" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <div className="admin-form-grid">
        <div className="admin-field">
          <label htmlFor={`edit-email-${userId}`}>Email</label>
          <input
            id={`edit-email-${userId}`}
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
        <div className="admin-field">
          <label htmlFor={`edit-name-${userId}`}>Display name</label>
          <input
            id={`edit-name-${userId}`}
            value={form.displayName}
            onChange={(e) => setForm({ ...form, displayName: e.target.value })}
          />
        </div>
        <div className="admin-field">
          <label htmlFor={`edit-password-${userId}`}>New password</label>
          <input
            id={`edit-password-${userId}`}
            type="password"
            placeholder="Leave blank to keep current"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>
        <div className="admin-field">
          <label htmlFor={`edit-role-${userId}`}>Role</label>
          <select
            id={`edit-role-${userId}`}
            value={form.role}
            disabled={isSelf}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          {isSelf && (
            <span className="admin-field-hint">You cannot change your own admin role.</span>
          )}
        </div>
        <div className="admin-field">
          <label htmlFor={`edit-verified-${userId}`}>Verified</label>
          <select
            id={`edit-verified-${userId}`}
            value={form.verified ? 'yes' : 'no'}
            onChange={(e) => setForm({ ...form, verified: e.target.value === 'yes' })}
          >
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </div>

        {form.role === 'DOCTOR' && (
          <>
            <div className="admin-field admin-field--full">
              <h3 className="admin-form-subtitle">Doctor profile</h3>
            </div>
            <div className="admin-field">
              <label htmlFor={`edit-specialty-${userId}`}>Specialty</label>
              <input
                id={`edit-specialty-${userId}`}
                required
                value={form.doctor.specialty}
                onChange={(e) =>
                  setForm({ ...form, doctor: { ...form.doctor, specialty: e.target.value } })
                }
              />
            </div>
            <div className="admin-field">
              <label htmlFor={`edit-years-${userId}`}>Years of experience</label>
              <input
                id={`edit-years-${userId}`}
                type="number"
                min={0}
                value={form.doctor.yearsExperience}
                onChange={(e) =>
                  setForm({ ...form, doctor: { ...form.doctor, yearsExperience: e.target.value } })
                }
              />
            </div>
            <div className="admin-field">
              <label htmlFor={`edit-presence-${userId}`}>Presence</label>
              <select
                id={`edit-presence-${userId}`}
                value={form.doctor.presence}
                onChange={(e) =>
                  setForm({ ...form, doctor: { ...form.doctor, presence: e.target.value } })
                }
              >
                {PRESENCE.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <div className="admin-form-actions">
          <button type="submit" className="btn btn-primary">
            Save changes
          </button>
          {err && <p style={{ color: 'crimson', margin: 0 }}>{err}</p>}
        </div>
      </div>
    </form>
  )
}
