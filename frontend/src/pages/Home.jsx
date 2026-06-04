import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SOSButton from '../features/SOSButton'
import { apiFetch } from '../lib/api.js'

const Home = () => {
  const [stats, setStats] = useState({ livesSaved: 10, transplants: 5, donors: 8 })

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const data = await apiFetch('/public/stats')
        if (!cancelled) setStats(data)
      } catch {
        /* keep defaults */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div>
      <section className="hero-section">
        <div className="hero-content">
          <h1>Wellness you can <span>Trust</span></h1>
          <p>
            Welcome to LifeFlo. A unified platform connecting organ donors,
            patients, and doctors to save lives through faster communication and donation.
          </p>
          <div style={{ display: 'flex', gap: '15px', justifyContent: 'center' }}>
            <Link to="/donate" className="btn btn-success">Start Donating</Link>
            <Link to="/doctors" className="btn btn-outline">Find a Doctor</Link>
          </div>

          <div style={{
            marginTop: '25px',
            padding: '15px',
            background: '#ffebee',
            borderRadius: '8px',
            border: '1px solid #ffcdd2',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            width: '100%',
            boxSizing: 'border-box',
          }}
          >
            <strong style={{ color: '#c62828', display: 'block', marginBottom: '8px' }}>Medical Emergency?</strong>
            <SOSButton style={{ padding: '10px 24px', width: '100%', maxWidth: '200px' }} />
          </div>
        </div>

        <div className="hero-image">
          <img src="https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80" alt="Medical Hands" />
        </div>
      </section>

      <section className="stats-container">
        <div className="stat-box">
          <h3>{stats.livesSaved}+</h3>
          <p>Lives Saved</p>
        </div>
        <div className="stat-box">
          <h3>{stats.transplants}+</h3>
          <p>Transplants</p>
        </div>
        <div className="stat-box">
          <h3>{stats.donors}+</h3>
          <p>Donors</p>
        </div>
      </section>

      <section className="container" style={{ marginTop: '2rem', textAlign: 'center' }}>
        <h2 style={{ fontSize: '2.2rem', marginBottom: '1rem', color: '#0056b3' }}>How LifeFlo Works</h2>
        <p style={{ color: '#666', marginBottom: '2rem' }}>Three simple steps to make a difference.</p>

        <div className="grid-layout">
          <Link to="/register" className="card-link">
            <div className="card">
              <span className="card-icon">📝</span>
              <h3>1. Register</h3>
              <p>Create your profile securely as a donor, patient, or doctor.</p>
              <span style={{ color: '#0056b3', marginTop: '10px', fontWeight: 'bold' }}>Join Now →</span>
            </div>
          </Link>

          <Link to="/donate" className="card-link">
            <div className="card">
              <span className="card-icon">🤝</span>
              <h3>2. Donate</h3>
              <p>Browse donation categories: Organs, Equipment, or Blood.</p>
              <span style={{ color: '#0056b3', marginTop: '10px', fontWeight: 'bold' }}>View Categories →</span>
            </div>
          </Link>

          <Link to="/doctors" className="card-link">
            <div className="card">
              <span className="card-icon">🏥</span>
              <h3>3. Consult</h3>
              <p>Connect with specialists and coordinate medical aid.</p>
              <span style={{ color: '#0056b3', marginTop: '10px', fontWeight: 'bold' }}>Find Doctors →</span>
            </div>
          </Link>
        </div>
      </section>
    </div>
  )
}

export default Home
