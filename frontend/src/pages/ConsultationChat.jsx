import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiFetch } from '../lib/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { chatWindowStyles as styles } from '../lib/chatUiStyles.js'

const POLL_MS = 2500

function bubbleSide(senderType, role) {
  if (senderType === 'SYSTEM') return 'system'
  if (role === 'PATIENT' && senderType === 'PATIENT') return 'mine'
  if (role === 'DOCTOR' && senderType === 'DOCTOR') return 'mine'
  return 'theirs'
}

export default function ConsultationChat() {
  const { consultationId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [title, setTitle] = useState('Consultation')
  const [subtitle, setSubtitle] = useState('')
  const [messages, setMessages] = useState([])
  const [inputText, setInputText] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [error, setError] = useState('')
  const chatEndRef = useRef(null)

  const loadConsultation = useCallback(async () => {
    if (!consultationId) return
    const data = await apiFetch(`/consultations/${consultationId}`)
    const c = data.consultation
    const docUser = c.doctor?.user
    const docName = docUser?.displayName || docUser?.email || 'Doctor'
    const pat = c.patient
    const patName = pat?.displayName || pat?.email || 'Patient'
    if (user?.role === 'PATIENT') {
      setTitle(docName)
      setSubtitle('Private consultation')
    } else if (user?.role === 'DOCTOR') {
      setTitle(patName)
      setSubtitle('Patient consultation')
    } else {
      setTitle(`${patName} ↔ ${docName}`)
      setSubtitle('Admin view')
    }
  }, [consultationId, user?.role])

  const loadMessages = useCallback(async () => {
    if (!consultationId) return
    const data = await apiFetch(`/consultations/${consultationId}/messages`)
    setMessages(data.messages ?? [])
  }, [consultationId])

  useEffect(() => {
    if (!user || !consultationId) return
    let cancelled = false
    ;(async () => {
      try {
        await loadConsultation()
        await loadMessages()
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load chat')
      }
    })()
    return () => { cancelled = true }
  }, [user, consultationId, loadConsultation, loadMessages])

  useEffect(() => {
    if (!consultationId || error) return
    const t = setInterval(() => {
      loadMessages().catch(() => {})
    }, POLL_MS)
    return () => clearInterval(t)
  }, [consultationId, loadMessages, error])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      alert('Voice input not supported in this browser.')
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = false
    setIsRecording(true)
    recognition.start()
    recognition.onend = () => setIsRecording(false)
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript
      setInputText((prev) => `${prev} ${transcript}`)
    }
  }

  const handleSend = async (e) => {
    e.preventDefault()
    if (!inputText.trim() || !consultationId) return
    const text = inputText.trim()
    setInputText('')
    try {
      await apiFetch(`/consultations/${consultationId}/messages`, {
        method: 'POST',
        json: { text },
      })
      await loadMessages()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Send failed')
    }
  }

  if (!user) {
    return (
      <div className="container">
        <p><Link to="/login">Log in</Link> to open this consultation.</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container">
        <p style={{ color: '#c62828' }}>{error}</p>
        <Link to="/dashboard" className="btn btn-outline">Back to dashboard</Link>
      </div>
    )
  }

  const role = user.role

  return (
    <div className="container">
      <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-outline" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <Link to="/dashboard" className="btn btn-outline">My dashboard</Link>
        {role === 'PATIENT' && <Link to="/doctors" className="btn btn-outline">Find doctors</Link>}
      </div>

      <div className="chat-window" style={styles.chatWindow}>
        <div className="chat-header" style={styles.chatHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={styles.avatarSmall}>{role === 'DOCTOR' ? '🧑' : '👨‍⚕️'}</div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{title}</h3>
              <span style={{ fontSize: '0.75rem', color: '#666' }}>{subtitle}</span>
            </div>
          </div>
          <span style={{ fontSize: '0.75rem', color: '#888' }}>Updates every {POLL_MS / 1000}s</span>
        </div>

        <div className="chat-body" style={styles.chatBody}>
          {messages.map((m) => {
            const side = bubbleSide(m.senderType, role)
            const alignRight = side === 'mine'
            const isSystem = side === 'system'
            return (
              <div
                key={m.id}
                style={{
                  ...styles.messageBubble,
                  alignSelf: alignRight ? 'flex-end' : 'flex-start',
                  backgroundColor: alignRight ? '#0056b3' : (isSystem ? '#f8f9fa' : '#e9ecef'),
                  color: alignRight ? 'white' : '#333',
                  maxWidth: isSystem ? '100%' : '70%',
                  textAlign: isSystem ? 'center' : 'left',
                  fontSize: isSystem ? '0.8rem' : '1rem',
                  border: isSystem ? 'none' : '1px solid transparent',
                }}
              >
                {m.body}
              </div>
            )
          })}
          <div ref={chatEndRef} />
        </div>

        <form onSubmit={handleSend} style={styles.chatFooter}>
          <button
            type="button"
            onClick={handleVoiceInput}
            className={isRecording ? 'pulsing-mic' : ''}
            style={{
              ...styles.iconBtn,
              backgroundColor: isRecording ? '#dc3545' : '#f8f9fa',
              color: isRecording ? 'white' : '#555',
            }}
            title="Speak"
          >
            🎙️
          </button>
          <input
            type="text"
            className="form-input"
            style={{ margin: 0, borderRadius: '20px', flex: 1 }}
            placeholder={isRecording ? 'Listening…' : 'Type a message…'}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" style={{ borderRadius: '20px' }}>Send</button>
        </form>
      </div>

      <style>{`
        .pulsing-mic { animation: pulse-red 1.5s infinite; }
        @keyframes pulse-red {
          0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(220, 53, 69, 0.7); }
          70% { transform: scale(1.05); box-shadow: 0 0 0 8px rgba(220, 53, 69, 0); }
          100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(220, 53, 69, 0); }
        }
      `}
      </style>
    </div>
  )
}
