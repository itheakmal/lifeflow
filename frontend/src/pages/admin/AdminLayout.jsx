import React from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'

const navItems = [
  { to: '/admin', end: true, label: 'Overview' },
  { to: '/admin/users', label: 'Users & donors' },
  { to: '/admin/doctors', label: 'Doctors' },
  { to: '/admin/donations', label: 'Donations' },
  { to: '/admin/funding', label: 'Zakat & funding' },
  { to: '/admin/aid', label: 'Aid requests' },
]

const linkStyle = ({ isActive }) => ({
  display: 'block',
  padding: '10px 14px',
  borderRadius: '6px',
  textDecoration: 'none',
  color: isActive ? '#fff' : '#c8d6e5',
  background: isActive ? '#0056b3' : 'transparent',
  fontWeight: isActive ? 600 : 400,
})

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f4f6f8' }}>
      <aside
        style={{
          width: '240px',
          background: '#1e2a38',
          color: '#fff',
          padding: '1.25rem 1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>LifeFlo Admin</div>
          <div style={{ fontSize: '0.8rem', color: '#95a5a6', marginTop: '4px' }}>Platform management</div>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} style={linkStyle}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div style={{ borderTop: '1px solid #34495e', paddingTop: '1rem', fontSize: '0.85rem' }}>
          <div style={{ color: '#bdc3c7', marginBottom: '8px' }}>{user?.email}</div>
          <Link to="/" style={{ color: '#74b9ff', fontSize: '0.85rem' }}>← Public site</Link>
          <button
            type="button"
            className="btn btn-outline"
            style={{ marginTop: '10px', width: '100%', color: '#fff', borderColor: '#7f8c8d' }}
            onClick={handleLogout}
          >
            Log out
          </button>
        </div>
      </aside>
      <main style={{ flex: 1, padding: '1.5rem 2rem', overflow: 'auto' }}>
        <Outlet />
      </main>
    </div>
  )
}
