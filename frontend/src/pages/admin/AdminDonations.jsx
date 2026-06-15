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

      <div className="admin-toolbar">
        <div className="admin-field">
          <label htmlFor="donation-category-filter">Filter by category</label>
          <select
            id="donation-category-filter"
            className="admin-select-inline"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <form onSubmit={createDonation} className="admin-form">
        <h2 className="admin-form-title">Record donation offer</h2>
        <div className="admin-form-grid admin-form-grid--single">
          <div className="admin-field">
            <label htmlFor="donation-donor-email">Donor email (optional)</label>
            <input
              id="donation-donor-email"
              type="email"
              value={form.donorEmail}
              onChange={(e) => setForm({ ...form, donorEmail: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="donation-category">Category</label>
            <select
              id="donation-category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="admin-field">
            <label htmlFor="donation-selection">Selection</label>
            <input
              id="donation-selection"
              placeholder="e.g. blood type, organ type"
              required
              value={form.selection}
              onChange={(e) => setForm({ ...form, selection: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="donation-details">Details</label>
            <textarea
              id="donation-details"
              required
              rows={3}
              value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="donation-address">Pickup / delivery address</label>
            <input
              id="donation-address"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="donation-phone">Contact phone</label>
            <input
              id="donation-phone"
              required
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
            />
          </div>
          <div className="admin-form-actions">
            <button type="submit" className="btn btn-primary">
              Add donation
            </button>
            {err && <p style={{ color: 'crimson', margin: 0 }}>{err}</p>}
          </div>
        </div>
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
                <select
                  className="admin-select-inline"
                  value={d.status}
                  onChange={(e) => updateStatus(d.id, e.target.value)}
                >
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
