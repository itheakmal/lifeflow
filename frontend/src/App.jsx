import React from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import { LocationProvider } from './context/LocationContext'
import Navbar from './components/Navbar'
import AdminRoute from './components/AdminRoute'

import Home from './pages/Home'
import DonateHub from './pages/DonateHub'
import DoctorConsult from './pages/DoctorConsult'
import Login from './pages/Login'
import Register from './pages/Register'
import EquipmentForm from './pages/EquipmentForm'
import FundraisingPage from './pages/FundraisingPage'
import Dashboard from './pages/Dashboard'
import ConsultationChat from './pages/ConsultationChat'
import AdminLayout from './pages/admin/AdminLayout'
import AdminHome from './pages/admin/AdminHome'
import AdminUsers from './pages/admin/AdminUsers'
import AdminDoctors from './pages/admin/AdminDoctors'
import AdminDonations from './pages/admin/AdminDonations'
import AdminFunding from './pages/admin/AdminFunding'
import AdminAid from './pages/admin/AdminAid'
import './App.css'

function AppShell() {
  const location = useLocation()
  const isAdminPortal = location.pathname.startsWith('/admin')

  return (
    <div className="app-container">
      {!isAdminPortal && <Navbar />}
      <div style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/donate" element={<DonateHub />} />
          <Route path="/doctors" element={<DoctorConsult />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/consultations/:consultationId/chat" element={<ConsultationChat />} />

          <Route path="/donate/equipment" element={<EquipmentForm />} />
          <Route path="/donate/organ" element={<EquipmentForm />} />
          <Route path="/donate/medicine" element={<EquipmentForm />} />
          <Route path="/donate/blood" element={<EquipmentForm />} />
          <Route path="/donate/tissue" element={<EquipmentForm />} />
          <Route path="/donate/fund" element={<FundraisingPage />} />

          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<AdminHome />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="doctors" element={<AdminDoctors />} />
            <Route path="donations" element={<AdminDonations />} />
            <Route path="funding" element={<AdminFunding />} />
            <Route path="aid" element={<AdminAid />} />
          </Route>
        </Routes>
      </div>

      {!isAdminPortal && (
        <footer style={{ background: '#333', color: 'white', textAlign: 'center', padding: '20px', marginTop: 'auto' }}>
          &copy; 2026 LifeFlo. Connecting Donors & Patients.
        </footer>
      )}
    </div>
  )
}

function App() {
  return (
    <LocationProvider>
      <Router>
        <AppShell />
      </Router>
    </LocationProvider>
  )
}

export default App
