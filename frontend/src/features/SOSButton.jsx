import React, { useContext, useState } from 'react'
import { LocationContext } from '../context/LocationContext'
import { apiFetch } from '../lib/api.js'

const SOSButton = () => {
  const { getCurrentLocation } = useContext(LocationContext)
  const [status, setStatus] = useState('IDLE')

  const handleSOS = async () => {
    if (!window.confirm('EMERGENCY: Alert nearby hospitals and donors?')) return

    setStatus('SENDING')
    try {
      const location = await getCurrentLocation()
      await apiFetch('/sos/alerts', {
        method: 'POST',
        json: { lat: location.lat, lng: location.lng },
      })
      setStatus('SENT')
      alert('SOS alert recorded. Hospital staff will be notified in-app.')
    } catch (error) {
      setStatus('IDLE')
      alert(error instanceof Error ? error.message : 'Could not send SOS')
    }
  }

  return (
    <button
      type="button"
      onClick={handleSOS}
      className="btn btn-danger"
      style={{ borderRadius: '50px', padding: '15px 30px', fontSize: '1.2rem' }}
    >
      {status === 'IDLE' && '🚨 SOS EMERGENCY'}
      {status === 'SENDING' && '📍 Locating...'}
      {status === 'SENT' && '✅ HELP SENT'}
    </button>
  )
}

export default SOSButton
