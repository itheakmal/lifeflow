import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { apiFetch } from '../lib/api.js'
import { useAuth } from '../context/AuthContext.jsx'

const pathToCategory = {
  '/donate/equipment': 'EQUIPMENT',
  '/donate/medicine': 'MEDICINE',
  '/donate/blood': 'BLOOD',
  '/donate/organ': 'ORGAN',
  '/donate/tissue': 'TISSUE',
}

const EquipmentForm = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const currentPath = location.pathname

  const formConfig = {
    '/donate/equipment': {
      title: 'Donate Medical Equipment',
      desc: 'Help patients regain mobility and comfort.',
      label1: 'Select Equipment',
      options1: ['Wheelchair', 'Oxygen Cylinder', 'Hospital Bed', 'Crutches', 'Walker', 'Nebulizer', 'Other'],
      label2: 'Condition',
      placeholder2: 'e.g. New, Used (Good), Needs Repair',
      showPhoto: true,
    },
    '/donate/medicine': {
      title: 'Donate Medicines',
      desc: 'Ensure medicines are not expired.',
      label1: 'Medicine Category',
      options1: ['Antibiotics', 'Pain Relief', 'Diabetes/Insulin', 'Heart/BP Meds', 'Vitamins/Supplements', 'Other'],
      label2: 'Expiry Date',
      placeholder2: 'MM/YYYY',
      showPhoto: true,
    },
    '/donate/blood': {
      title: 'Register as Blood Donor',
      desc: 'Your donation can save a life immediately.',
      label1: 'Select Blood Group',
      options1: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'],
      label2: 'Last Donation Date',
      placeholder2: 'Leave empty if first time',
      showPhoto: false,
    },
    '/donate/organ': {
      title: 'Organ Donation Pledge',
      desc: 'Pledge your organs to save lives after you.',
      label1: 'Organ to Pledge',
      options1: ['Kidneys', 'Liver', 'Heart', 'Lungs', 'Pancreas', 'Eyes (Corneas)', 'All Viable Organs'],
      label2: 'Medical History',
      placeholder2: 'Any major conditions we should know?',
      showPhoto: false,
    },
    '/donate/tissue': {
      title: 'Tissue & Eye Donation',
      desc: 'Help restore sight and heal burns.',
      label1: 'Tissue Type',
      options1: ['Corneas (Eyes)', 'Skin', 'Heart Valves', 'Bone', 'Tendons'],
      label2: 'Donor Age',
      placeholder2: 'Age of the donor',
      showPhoto: false,
    },
    '/donate/volunteer': {
      title: 'Volunteer Registration',
      desc: 'Join our team of heroes.',
      label1: 'Preferred Role',
      options1: ['General Helper', 'Nurse / Medical Staff', 'Driver / Transport', 'Coordinator', 'Fundraiser'],
      label2: 'Availability',
      placeholder2: 'e.g. Weekends, Evenings',
      showPhoto: true,
    },
    '/donate/hair': {
      title: 'Hair Donation',
      desc: 'Donate hair for cancer patients\' wigs.',
      label1: 'Hair Length',
      options1: ['10-12 inches', '12-15 inches', '15+ inches', 'Less than 10 inches'],
      label2: 'Hair Type',
      placeholder2: 'e.g. Natural, Treated, Curly',
      showPhoto: true,
    },
    '/donate/marrow': {
      title: 'Bone Marrow Registry',
      desc: 'Register as a potential stem cell donor.',
      label1: 'Select Age Group',
      options1: ['18-25', '26-35', '36-45', '46+ (Not eligible)'],
      label2: 'Health Status',
      placeholder2: 'Any chronic illnesses?',
      showPhoto: false,
    },
  }
  const config = formConfig[currentPath] || {
    title: 'General Donation',
    desc: 'Thank you for your support.',
    label1: 'Donation Type',
    options1: ['Money', 'Goods', 'Service', 'Other'],
    label2: 'Details',
    placeholder2: 'Additional information',
    showPhoto: true,
  }

  const [formData, setFormData] = useState({
    selection: '',
    details: '',
    address: '',
    contact: '',
  })
  const [photoFile, setPhotoFile] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!user) {
      navigate('/login')
      return
    }
    const category = pathToCategory[currentPath]
    if (!category) {
      setError('This donation type is not available via API yet.')
      return
    }
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('category', category)
      fd.append('selection', formData.selection)
      fd.append('details', formData.details)
      fd.append('address', formData.address)
      fd.append('contactPhone', formData.contact)
      if (photoFile) fd.append('photo', photoFile)

      await apiFetch('/donations', { method: 'POST', body: fd })
      alert(`Thank you! Your donation offer "${formData.selection}" was submitted.`)
      setFormData({ selection: '', details: '', address: '', contact: '' })
      setPhotoFile(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submit failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container">
      <div className="form-wrapper">
        <h2 style={{ textAlign: 'center', color: '#0056b3' }}>{config.title}</h2>
        <p style={{ textAlign: 'center', marginBottom: '20px', color: '#666' }}>
          {config.desc}
        </p>
        {!user && (
          <p style={{ textAlign: 'center', color: '#c62828', marginBottom: '12px' }}>
            Please <button type="button" className="btn btn-outline" style={{ margin: '0 4px' }} onClick={() => navigate('/login')}>log in</button>
            {' '}to submit a donation (traceability).
          </p>
        )}
        {error && <p style={{ color: '#c62828', textAlign: 'center' }}>{error}</p>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>{config.label1}</label>
            <select
              className="form-input"
              required
              value={formData.selection}
              onChange={(e) => setFormData({ ...formData, selection: e.target.value })}
            >
              <option value="" disabled>-- Select Option --</option>
              {config.options1.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>{config.label2}</label>
            <input
              type="text"
              className="form-input"
              placeholder={config.placeholder2}
              required
              value={formData.details}
              onChange={(e) => setFormData({ ...formData, details: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Address / Location</label>
            <textarea
              className="form-input"
              rows="3"
              placeholder="Enter your current address"
              required
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Contact Number</label>
            <input
              type="tel"
              className="form-input"
              placeholder="Your phone number"
              required
              value={formData.contact}
              onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
            />
          </div>

          {config.showPhoto && (
            <div className="form-group">
              <label>Upload Photo (Optional)</label>
              <input
                type="file"
                className="form-input"
                accept="image/*"
                onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              />
            </div>
          )}

          <button type="submit" className="btn btn-success" style={{ width: '100%' }} disabled={busy}>
            {busy ? 'Submitting…' : 'Submit Donation'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default EquipmentForm
