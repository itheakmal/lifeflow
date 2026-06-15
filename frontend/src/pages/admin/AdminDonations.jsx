import React, { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../../lib/api.js'

const CATEGORIES = ['EQUIPMENT', 'MEDICINE', 'BLOOD', 'ORGAN', 'TISSUE']
const STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'MATCHED', 'COMPLETED', 'CANCELLED']

export default function AdminDonations() {
  const [donations, setDonations] = useState([])
  const [category, setCategory] = useState('')
  const [err, setErr] = useState('')
  const [form, setForm] = useState({
    donorEmail: '',
    category: 'BLOOD',
    selection: '',
    details: '',
    address: '',
    contactPhone: '',
  })

  const load = useCallback(async () => {
    const path = category ? `/admin/donations?category=${category}` : '/admin/donations'
    const data = await apiFetch(path)
    setDonations(data.donations ?? [])
  }, [category])

  useEffect(() => {
    load().catch((e) => setErr(e instanceof Error ? e.message : 'Load failed'))
  }, [load])

  const updateStatus = async (id, status) => {
    try {
      await apiFetch(`/admin/donations/${id}`, { method: 'PATCH', json: { status } })
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Update failed')
    }
  }

  const createDonation = async (e) => {
    e.preventDefault()
    setErr('')
    try {
      await apiFetch('/admin/donations', {
        method: 'POST',
        json: {
          ...form,
          donorEmail: form.donorEmail || undefined,
        },
      })
      setForm({
        donorEmail: '',
        category: 'BLOOD',
        selection: '',
        details: '',
        address: '',
        contactPhone: '',
      })
      await load()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Create failed')
    }
  }

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Donations</h1>

      <label style={{ marginBottom: '1rem', display: 'block' }}>
        Filter category{' '}
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>

      <form
        onSubmit={createDonation}
        style={{
          background: '#fff',
          padding: '1rem',
          borderRadius: '8px',
          marginBottom: '1.5rem',
          display: 'grid',
          gap: '10px',
        }}
      >
        <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Record donation offer</h2>
        <input placeholder="Donor email (optional)" value={form.donorEmail} onChange={(e) => setForm({ ...form, donorEmail: e.target.value })} />
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input placeholder="Selection (e.g. blood type)" required value={form.selection} onChange={(e) => setForm({ ...form, selection: e.target.value })} />
        <textarea placeholder="Details" required rows={2} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} />
        <input placeholder="Pickup / delivery address" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <input placeholder="Contact phone" required value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
        <button type="submit" className="btn btn-primary" style={{ justifySelf: 'start' }}>
          Add donation
        </button>
        {err && <p style={{ color: 'crimson', margin: 0 }}>{err}</p>}
      </form>

      <table className="data-table" style={{ width: '100%', background: '#fff', borderRadius: '8px' }}>
        <thead>
          <tr>
            <th>Category</th>
            <th>Selection</th>
            <th>Donor</th>
            <th>Status</th>
            <th>Submitted</th>
          </tr>
        </thead>
        <tbody>
          {donations.map((d) => (
            <tr key={d.id}>
              <td>{d.category}</td>
              <td>{d.selection}</td>
              <td>{d.user?.email ?? 'Anonymous'}</td>
              <td>
                <select value={d.status} onChange={(e) => updateStatus(d.id, e.target.value)}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </td>
              <td>{new Date(d.createdAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
