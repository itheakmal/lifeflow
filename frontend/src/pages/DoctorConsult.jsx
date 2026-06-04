import React, { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiFetch } from '../lib/api.js'
import { useAuth } from '../context/AuthContext.jsx'

const presenceToLabel = {
  ONLINE: 'Online',
  OFFLINE: 'Offline',
  BUSY: 'Busy',
}

const DoctorConsult = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [doctors, setDoctors] = useState([])
  const [loadError, setLoadError] = useState('')
  const [filter, setFilter] = useState('All')

  const loadDoctors = useCallback(async () => {
    setLoadError('')
    try {
      const q = filter === 'All' ? '' : `?specialty=${encodeURIComponent(filter)}`
      const data = await apiFetch(`/doctors${q}`)
      setDoctors(data.doctors ?? [])
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Failed to load doctors')
    }
  }, [filter])

  useEffect(() => {
    loadDoctors()
  }, [loadDoctors])

  const startConsultation = async (doc) => {
    if (user?.role !== 'PATIENT') {
      alert('Log in with a patient account (e.g. patient@lifeflo.local) to start a consultation.')
      return
    }
    try {
      const data = await apiFetch('/consultations', {
        method: 'POST',
        json: { doctorId: doc.id },
      })
      navigate(`/consultations/${data.consultationId}/chat`)
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Could not start consultation')
    }
  }

  return (
    <div className="container">
      <h2 style={{ textAlign: 'center', marginBottom: '20px', color: '#0056b3' }}>Consult Specialized Doctors</h2>
      {user?.role === 'DOCTOR' && (
        <p style={{ textAlign: 'center', color: '#0056b3', marginBottom: '12px' }}>
          <Link to="/dashboard">My dashboard</Link>
          {' · '}
          Open <strong>Consultations</strong> to reply to patients (live polling on the chat page).
        </p>
      )}
      {user?.role !== 'PATIENT' && user?.role !== 'DOCTOR' && (
        <p style={{ textAlign: 'center', color: '#666', marginBottom: '16px' }}>
          Tip: use the seeded patient account <strong>patient@lifeflo.local</strong> / <strong>password123</strong> to start chats.
          {' '}
          <Link to="/login">Login</Link>
        </p>
      )}
      {loadError && <p style={{ textAlign: 'center', color: '#c62828' }}>{loadError}</p>}

      <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '30px', flexWrap: 'wrap' }}>
        {['All', 'Cardiologist', 'General Physician', 'Ophthalmologist'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`btn ${filter === cat ? 'btn-primary' : 'btn-outline'}`}
            style={{ padding: '5px 15px', fontSize: '0.9rem' }}
          >
            {cat}
          </button>
        ))}
      </div>
      <div className="grid-layout">
        {doctors.map((doc) => {
          const statusLabel = presenceToLabel[doc.status] ?? doc.status
          const offline = doc.status === 'OFFLINE'
          return (
            <div key={doc.id} className="card" style={{ textAlign: 'left', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '15px' }}>
                <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: '#e0e0e0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
                  👨‍⚕️
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem' }}>{doc.name}</h3>
                  <small style={{ color: '#666' }}>{doc.spec}</small>
                </div>
              </div>

              <p><strong>Experience:</strong> {doc.exp}</p>
              <div style={{ marginBottom: '15px' }}>
                Status: <span className={`status-badge ${String(statusLabel).toLowerCase()}`}>{statusLabel}</span>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%', marginTop: 'auto' }}
                disabled={offline}
                onClick={() => startConsultation(doc)}
              >
                {offline ? 'Currently Unavailable' : 'Start Chat Consultation'}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default DoctorConsult
