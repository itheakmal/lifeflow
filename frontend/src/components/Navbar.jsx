import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const Navbar = () => {
  const { user, logout, loading } = useAuth()

  return (
    <nav className="navbar">
      <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#0056b3' }}>
        LifeFlo
      </div>
      <ul className="nav-links">
        <li><Link to="/">Home</Link></li>
        <li><Link to="/donate">Donate</Link></li>
        <li><Link to="/doctors">Consult</Link></li>
        {!loading && user && <li><Link to="/dashboard">My dashboard</Link></li>}
        {!loading && user?.role === 'ADMIN' && <li><Link to="/admin">Admin portal</Link></li>}
      </ul>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {!loading && user && (
          <span style={{ fontSize: '0.85rem', color: '#555' }}>
            {user.displayName || user.email} ({user.role})
          </span>
        )}
        {!loading && user ? (
          <button type="button" className="btn btn-outline" onClick={logout}>
            Log out
          </button>
        ) : (
          <>
            <Link to="/register" className="btn btn-outline">Register</Link>
            <Link to="/login" className="btn btn-primary">Login</Link>
          </>
        )}
      </div>
    </nav>
  )
}

export default Navbar
