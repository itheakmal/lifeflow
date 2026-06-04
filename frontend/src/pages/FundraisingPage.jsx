import React, { useEffect, useState } from 'react'
import { apiFetch } from '../lib/api.js'

const FundraisingPage = () => {
  const [amount, setAmount] = useState('')
  const [customAmount, setCustomAmount] = useState('')
  const [cause, setCause] = useState('General Medical Fund')
  const [paymentMethod, setPaymentMethod] = useState('card')
  const [raised, setRaised] = useState(14500)
  const [goal, setGoal] = useState(20000)
  const [error, setError] = useState('')

  const presetAmounts = [10, 25, 50, 100, 500]

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const data = await apiFetch('/funding/campaigns')
        const c = data.campaigns?.[0]
        if (c && !cancelled) {
          setGoal(Number(c.goalAmount))
          setRaised(Number(c.raisedAmount))
        }
      } catch {
        /* defaults */
      }
    })()
    return () => { cancelled = true }
  }, [])

  const handleDonate = async (e) => {
    e.preventDefault()
    const finalAmount = amount === 'custom' ? Number(customAmount) : Number(amount)

    if (!finalAmount || finalAmount <= 0) {
      alert('Please enter a valid donation amount.')
      return
    }

    setError('')
    try {
      await apiFetch('/funding/contributions', {
        method: 'POST',
        json: {
          amount: finalAmount,
          currency: 'USD',
          causeKey: cause,
          paymentMethod,
          campaignSlug: 'lifeflo-general',
        },
      })
      alert(`Thank you! Donation of $${finalAmount} for "${cause}" recorded (mock payment completed).`)
      const data = await apiFetch('/funding/campaigns')
      const c = data.campaigns?.[0]
      if (c) {
        setRaised(Number(c.raisedAmount))
        setGoal(Number(c.goalAmount))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Donation failed')
    }
  }

  const pct = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0

  return (
    <div className="container">
      <div className="form-wrapper" style={{ maxWidth: '600px' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h2 style={{ color: '#28a745', fontSize: '2rem' }}>💖 Donate Funds</h2>
          <p style={{ color: '#666' }}>Your contribution saves lives. Proceeds support verified patient campaigns.</p>
        </div>

        <div style={{ background: '#e9ecef', borderRadius: '10px', height: '20px', marginBottom: '10px', overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, background: '#28a745', height: '100%' }} />
        </div>
        <p style={{ textAlign: 'center', fontSize: '0.9rem', marginBottom: '2rem', color: '#666' }}>
          <strong>${raised.toLocaleString()}</strong> raised of ${goal.toLocaleString()} goal
        </p>

        {error && <p style={{ color: '#c62828', textAlign: 'center', marginBottom: '1rem' }}>{error}</p>}

        <form onSubmit={handleDonate}>
          <div className="form-group">
            <label style={{ fontWeight: 'bold' }}>I want to support:</label>
            <select
              className="form-input"
              value={cause}
              onChange={(e) => setCause(e.target.value)}
            >
              <option value="General Medical Fund">General Medical Fund (Most Needed)</option>
              <option value="Cancer Treatment">Cancer Patient Support</option>
              <option value="Organ Transplant">Organ Transplant Surgeries</option>
              <option value="Zakat">Zakat / Charity (Verified)</option>
              <option value="Emergency Relief">Emergency Disaster Relief</option>
            </select>
          </div>

          <div className="form-group">
            <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '10px' }}>Select Amount (USD)</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))', gap: '10px', marginBottom: '15px' }}>
              {presetAmounts.map((val) => (
                <button
                  key={val}
                  type="button"
                  className={amount === val ? 'btn btn-success' : 'btn btn-outline'}
                  style={{ padding: '10px' }}
                  onClick={() => { setAmount(val); setCustomAmount('') }}
                >
                  ${val}
                </button>
              ))}
              <button
                type="button"
                className={amount === 'custom' ? 'btn btn-success' : 'btn btn-outline'}
                onClick={() => setAmount('custom')}
              >
                Custom
              </button>
            </div>

            {amount === 'custom' && (
              <input
                type="number"
                className="form-input"
                placeholder="Enter custom amount"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                autoFocus
                min="1"
              />
            )}
          </div>

          <div className="form-group">
            <label style={{ fontWeight: 'bold' }}>Payment Method</label>
            <div style={{ display: 'flex', gap: '15px', marginTop: '5px' }}>
              <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <input
                  type="radio"
                  name="payment"
                  value="card"
                  checked={paymentMethod === 'card'}
                  onChange={() => setPaymentMethod('card')}
                />
                Credit/Debit Card
              </label>
              <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <input
                  type="radio"
                  name="payment"
                  value="paypal"
                  checked={paymentMethod === 'paypal'}
                  onChange={() => setPaymentMethod('paypal')}
                />
                PayPal
              </label>
            </div>
          </div>

          <button type="submit" className="btn btn-success" style={{ width: '100%', fontSize: '1.2rem', marginTop: '20px' }}>
            Donate Now
          </button>
        </form>
      </div>
    </div>
  )
}

export default FundraisingPage
