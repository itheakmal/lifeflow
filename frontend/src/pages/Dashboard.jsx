import React, { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiFetch } from '../lib/api.js'
import { useAuth } from '../context/AuthContext.jsx'

const TABS = [
  { id: 'donations', label: 'My donations' },
  { id: 'consultations', label: 'Consultations' },
  { id: 'aid', label: 'Aid requests' },
  { id: 'giving', label: 'My giving' },
  { id: 'notifications', label: 'Notifications' },
]

export default function Dashboard() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState('donations')

  const [donations, setDonations] = useState([])
  const [consultations, setConsultations] = useState([])
  const [aidRequests, setAidRequests] = useState([])
  const [contributions, setContributions] = useState([])
  const [notifications, setNotifications] = useState([])
  const [err, setErr] = useState('')

  const showAid = user?.role === 'PATIENT' || user?.role === 'ADMIN'

  const loadDonations = useCallback(async () => {
    const data = await apiFetch('/donations/mine')
    setDonations(data.donations ?? [])
  }, [])

  const loadConsultations = useCallback(async () => {
    const data = await apiFetch('/consultations')
    setConsultations(data.consultations ?? [])
  }, [])

  const loadAid = useCallback(async () => {
    if (!showAid) return
    const data = await apiFetch('/aid-requests')
    setAidRequests(data.aidRequests ?? [])
  }, [showAid])

  const loadGiving = useCallback(async () => {
    const data = await apiFetch('/funding/contributions/mine')
    setContributions(data.contributions ?? [])
  }, [])

  const loadNotifications = useCallback(async () => {
    const data = await apiFetch('/notifications')
    setNotifications(data.notifications ?? [])
  }, [])

  const dismissNotification = useCallback(async (id) => {
    try {
      await apiFetch(`/notifications/${id}`, { method: 'DELETE' })
      setNotifications((prev) => prev.filter((n) => n.id !== id))
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Could not dismiss')
    }
  }, [])

  const openChatFromNotification = useCallback(
    async (id, consultationId) => {
      try {
        await apiFetch(`/notifications/${id}`, { method: 'DELETE' })
        setNotifications((prev) => prev.filter((n) => n.id !== id))
        navigate(`/consultations/${consultationId}/chat`)
      } catch (e) {
        alert(e instanceof Error ? e.message : 'Could not open chat')
      }
    },
    [navigate],
  )

  useEffect(() => {
    if (loading || !user) return
    setErr('')
    const run = async () => {
      try {
        if (tab === 'donations') await loadDonations()
        if (tab === 'consultations') await loadConsultations()
        if (tab === 'aid') await loadAid()
        if (tab === 'giving') await loadGiving()
        if (tab === 'notifications') await loadNotifications()
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Failed to load')
      }
    }
    run()
  }, [loading, user, tab, loadDonations, loadConsultations, loadAid, loadGiving, loadNotifications])

  useEffect(() => {
    if (!user || tab !== 'consultations') return
    const t = setInterval(() => {
      loadConsultations().catch(() => {})
    }, 5000)
    return () => clearInterval(t)
  }, [user, tab, loadConsultations])

  useEffect(() => {
    if (!user || tab !== 'notifications') return
    const t = setInterval(() => {
      loadNotifications().catch(() => {})
    }, 8000)
    return () => clearInterval(t)
  }, [user, tab, loadNotifications])

  if (loading) {
    return <div className="container"><p>Loading…</p></div>
  }

  if (!user) {
    return (
      <div className="container">
        <p>Please <Link to="/login">log in</Link> to view your dashboard.</p>
      </div>
    )
  }

  const visibleTabs = TABS.filter((t) => {
    if (t.id === 'aid') return showAid
    return true
  })

  const counterpartyLabel = (c) => {
    if (user.role === 'PATIENT') {
      const u = c.doctor?.user
      return u?.displayName || u?.email || 'Doctor'
    }
    if (user.role === 'DOCTOR') {
      const p = c.patient
      return p?.displayName || p?.email || 'Patient'
    }
    const u = c.doctor?.user
    const p = c.patient
    return `${p?.email || 'Patient'} → ${u?.email || 'Doctor'}`
  }

  return (
    <div className="container" style={{ maxWidth: '960px' }}>
      <h2 style={{ color: '#0056b3', marginBottom: '8px' }}>My dashboard</h2>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        View your donations, consultation history, and messages. Doctors: open <strong>Consultations</strong> to see patient threads and reply from the chat screen (messages refresh automatically).
      </p>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
        {visibleTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className={tab === t.id ? 'btn btn-primary' : 'btn btn-outline'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {err && <p style={{ color: '#c62828', marginBottom: '12px' }}>{err}</p>}

      {tab === 'donations' && (
        <section>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '12px' }}>Donation offers you submitted</h3>
          {donations.length === 0 ? (
            <p style={{ color: '#666' }}>No donations yet. <Link to="/donate">Browse categories</Link></p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Category</th>
                    <th>Item</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {donations.map((d) => (
                    <tr key={d.id}>
                      <td>{new Date(d.createdAt).toLocaleString()}</td>
                      <td>{d.category}</td>
                      <td>{d.selection}</td>
                      <td>{d.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'consultations' && (
        <section>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '12px' }}>Consultation threads</h3>
          <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '12px' }}>
            List refreshes every 5s while you stay on this tab. Open a thread to chat (polls every few seconds on the chat page).
          </p>
          {user.role === 'PATIENT' && (
            <p style={{ marginBottom: '12px' }}>
              <Link to="/doctors" className="btn btn-outline">Start a new consultation</Link>
            </p>
          )}
          {consultations.length === 0 ? (
            <p style={{ color: '#666' }}>
              {user.role === 'DOCTOR'
                ? 'No consultations yet. Patients appear here after they start a chat with you.'
                : 'No consultations yet.'}
            </p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {consultations.map((c) => (
                <li
                  key={c.id}
                  style={{
                    border: '1px solid #e0e0e0',
                    borderRadius: '8px',
                    padding: '12px 16px',
                    marginBottom: '10px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <strong>{counterpartyLabel(c)}</strong>
                    <div style={{ fontSize: '0.85rem', color: '#666' }}>
                      {c.status} · updated {new Date(c.updatedAt).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => navigate(`/consultations/${c.id}/chat`)}
                  >
                    Open chat
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'aid' && showAid && (
        <section>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '12px' }}>Patient aid requests</h3>
          {aidRequests.length === 0 ? (
            <p style={{ color: '#666' }}>No aid requests on file.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {aidRequests.map((a) => (
                <li key={a.id} style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '12px', marginBottom: '10px' }}>
                  <strong>{a.title}</strong> — <span style={{ color: '#666' }}>{a.status}</span>
                  <p style={{ margin: '8px 0 0', fontSize: '0.95rem' }}>{a.description}</p>
                  {a.amountNeeded != null && (
                    <p style={{ margin: '6px 0 0', fontSize: '0.9rem' }}>Amount: {String(a.amountNeeded)}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'giving' && (
        <section>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '12px' }}>Fund contributions</h3>
          {contributions.length === 0 ? (
            <p style={{ color: '#666' }}>No recorded contributions. <Link to="/donate/fund">Donate funds</Link></p>
          ) : (
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Cause</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {contributions.map((x) => (
                  <tr key={x.id}>
                    <td>{new Date(x.createdAt).toLocaleString()}</td>
                    <td>{String(x.amount)} {x.currency}</td>
                    <td>{x.causeKey}</td>
                    <td>{x.paymentStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {tab === 'notifications' && (
        <section>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '12px' }}>In-app notifications</h3>
          <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '12px' }}>
            Refreshes every 8s on this tab. Opening a chat or clicking <strong>Dismiss</strong> removes that notification permanently. New consultations and chat messages create new entries for doctors and patients; hospital/admin accounts still receive SOS alerts.
          </p>
          {notifications.length === 0 ? (
            <p style={{ color: '#666' }}>No notifications.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {notifications.map((n) => {
                const meta = n.meta && typeof n.meta === 'object' ? n.meta : null
                const cid = meta && typeof meta.consultationId === 'string' ? meta.consultationId : null
                return (
                  <li key={n.id} style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '12px', marginBottom: '8px' }}>
                    <strong>{n.title}</strong>
                    <p style={{ margin: '6px 0 0', fontSize: '0.9rem' }}>{n.body}</p>
                    <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <small style={{ color: '#888' }}>{new Date(n.createdAt).toLocaleString()}</small>
                      {cid && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '4px 12px', fontSize: '0.85rem' }}
                          onClick={() => openChatFromNotification(n.id, cid)}
                        >
                          Open chat
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '4px 12px', fontSize: '0.85rem' }}
                        onClick={() => dismissNotification(n.id)}
                      >
                        Dismiss
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}

      <style>{`
        .dash-table { width: 100%; border-collapse: collapse; font-size: 0.95rem; }
        .dash-table th, .dash-table td { border: 1px solid #e0e0e0; padding: 8px 10px; text-align: left; }
        .dash-table th { background: #f8f9fa; }
      `}
      </style>
    </div>
  )
}
