import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { LocationProvider } from './context/LocationContext'
import Navbar from './components/Navbar'

import Home from './pages/Home'
import DonateHub from './pages/DonateHub'
import DoctorConsult from './pages/DoctorConsult'
import Login from './pages/Login'
import Register from './pages/Register'
import EquipmentForm from './pages/EquipmentForm'
import FundraisingPage from './pages/FundraisingPage'
import Dashboard from './pages/Dashboard'
import ConsultationChat from './pages/ConsultationChat'
import './App.css'

function App() {
  return (
    <LocationProvider>
      <Router>
        <div className="app-container">
          <Navbar />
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
            </Routes>
          </div>

          <footer style={{ background: '#333', color: 'white', textAlign: 'center', padding: '20px', marginTop: 'auto' }}>
            &copy; 2026 LifeFlo. Connecting Donors & Patients.
          </footer>
        </div>
      </Router>
    </LocationProvider>
  )
}

export default App
