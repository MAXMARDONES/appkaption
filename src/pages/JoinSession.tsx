import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getSessionByJoinCode, joinSession } from '../lib/supabase'
import { io, Socket } from 'socket.io-client'
import { Globe, Users, Loader2, AlertCircle, CheckCircle, Volume2 } from 'lucide-react'

export default function JoinSession() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  
  const [session, setSession] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [joined, setJoined] = useState(false)
  const [targetLanguage, setTargetLanguage] = useState('es')
  const [deviceId] = useState(() => {
    // Generate or retrieve device ID
    let id = localStorage.getItem('deviceId')
    if (!id) {
      id = `device-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      localStorage.setItem('deviceId', id)
    }
    return id
  })
  
  const [socket, setSocket] = useState<Socket | null>(null)
  const [translationText, setTranslationText] = useState<{
    original: string
    translated: string
    timestamp: number
  } | null>(null)
  const [participantCount, setParticipantCount] = useState(0)
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting')

  useEffect(() => {
    if (!code) {
      navigate('/')
      return
    }
    loadSession()
  }, [code, navigate])

  const loadSession = async () => {
    try {
      const sessionData = await getSessionByJoinCode(code!)
      if (!sessionData) {
        setError('Session not found or not active')
        setLoading(false)
        return
      }
      setSession(sessionData)
      setTargetLanguage(sessionData.target_language)
      setLoading(false)
    } catch (err) {
      console.error('Error loading session:', err)
      setError('Failed to load session')
      setLoading(false)
    }
  }

  const handleJoinSession = async () => {
    if (!session) return
    
    try {
      // Join session in database
      await joinSession(session.id, deviceId, targetLanguage)
      
      // Connect to WebSocket
      const serverUrl = import.meta.env.PROD 
        ? window.location.origin 
        : 'http://localhost:3001'
      
      const newSocket = io(serverUrl, {
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000
      })
      
      newSocket.on('connect', () => {
        console.log('Connected to server')
        setConnectionStatus('connected')
        
        // Join the session room
        newSocket.emit('join-session', {
          sessionId: session.id,
          deviceId,
          targetLanguage,
          sourceLanguage: session.source_language
        })
      })
      
      newSocket.on('joined-session', (data) => {
        console.log('Joined session:', data)
        setParticipantCount(data.participantCount)
        setJoined(true)
      })
      
      newSocket.on('translation-update', (data) => {
        setTranslationText({
          original: data.originalText,
          translated: data.translatedText,
          timestamp: data.timestamp
        })
      })
      
      newSocket.on('participant-joined', (data) => {
        setParticipantCount(data.participantCount)
      })
      
      newSocket.on('participant-left', (data) => {
        setParticipantCount(data.participantCount)
      })
      
      newSocket.on('session-control-update', (data) => {
        if (data.action === 'stop') {
          setConnectionStatus('disconnected')
          setError('Session has ended')
        }
      })
      
      newSocket.on('disconnect', () => {
        console.log('Disconnected from server')
        setConnectionStatus('disconnected')
      })
      
      setSocket(newSocket)
    } catch (err) {
      console.error('Error joining session:', err)
      setError('Failed to join session')
    }
  }

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'it', name: 'Italian' },
    { code: 'pt', name: 'Portuguese' },
    { code: 'zh', name: 'Chinese' },
    { code: 'ja', name: 'Japanese' }
  ]

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0a0f1c 0%, #1a2332 100%)'
      }}>
        <Loader2 style={{ 
          width: '3rem', 
          height: '3rem', 
          color: '#4ade80',
          animation: 'spin 1s linear infinite'
        }} />
      </div>
    )
  }

  if (error && !session) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0a0f1c 0%, #1a2332 100%)',
        padding: '2rem'
      }}>
        <div style={{
          textAlign: 'center',
          maxWidth: '400px'
        }}>
          <AlertCircle style={{ 
            width: '4rem', 
            height: '4rem', 
            color: '#f87171',
            margin: '0 auto 1rem'
          }} />
          <h2 style={{ 
            fontSize: '1.5rem', 
            fontWeight: 'bold', 
            color: 'white',
            marginBottom: '0.5rem'
          }}>
            {error}
          </h2>
          <p style={{ 
            color: 'rgba(255, 255, 255, 0.6)',
            marginBottom: '2rem'
          }}>
            Please check your join code and try again
          </p>
          <button
            onClick={() => navigate('/')}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',
              border: 'none',
              borderRadius: '0.5rem',
              color: 'black',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  if (!joined) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0a0f1c 0%, #1a2332 100%)',
        padding: '2rem'
      }}>
        <div style={{
          width: '100%',
          maxWidth: '500px',
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '1rem',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          padding: '2rem'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h1 style={{
              fontSize: '2rem',
              fontWeight: 'bold',
              background: 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              marginBottom: '0.5rem'
            }}>
              Join Session
            </h1>
            <p style={{
              color: 'rgba(255, 255, 255, 0.6)',
              fontSize: '0.875rem'
            }}>
              {session?.name}
            </p>
          </div>

          <div style={{
            background: 'rgba(0, 0, 0, 0.3)',
            borderRadius: '0.75rem',
            padding: '1rem',
            marginBottom: '1.5rem'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '0.75rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Globe style={{ width: '1rem', height: '1rem', color: 'rgba(255, 255, 255, 0.6)' }} />
                <span style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>
                  Source Language
                </span>
              </div>
              <span style={{ fontSize: '0.875rem', fontWeight: '600', color: 'white' }}>
                {languages.find(l => l.code === session?.source_language)?.name}
              </span>
            </div>
            
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users style={{ width: '1rem', height: '1rem', color: 'rgba(255, 255, 255, 0.6)' }} />
                <span style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>
                  Max Participants
                </span>
              </div>
              <span style={{ fontSize: '0.875rem', fontWeight: '600', color: 'white' }}>
                {session?.max_participants}
              </span>
            </div>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{
              display: 'block',
              marginBottom: '0.5rem',
              fontSize: '0.875rem',
              color: 'rgba(255, 255, 255, 0.8)'
            }}>
              Select Your Language
            </label>
            <select
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '0.5rem',
                color: 'white',
                fontSize: '0.875rem'
              }}
            >
              {languages
                .filter(lang => lang.code !== session?.source_language)
                .map(lang => (
                  <option key={lang.code} value={lang.code} style={{ background: '#0f172a' }}>
                    {lang.name}
                  </option>
                ))}
            </select>
          </div>

          <button
            onClick={handleJoinSession}
            style={{
              width: '100%',
              padding: '0.75rem',
              background: 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',
              border: 'none',
              borderRadius: '0.5rem',
              color: 'black',
              fontWeight: '600',
              fontSize: '1rem',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.02)'
              e.currentTarget.style.boxShadow = '0 10px 20px rgba(74, 222, 128, 0.3)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)'
              e.currentTarget.style.boxShadow = 'none'
            }}
          >
            Join Session
          </button>
        </div>
      </div>
    )
  }

  // Joined view - showing translations
  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0f1c 0%, #1a2332 100%)',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Status Bar */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.3)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        padding: '1rem',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              width: '0.75rem',
              height: '0.75rem',
              borderRadius: '50%',
              background: connectionStatus === 'connected' ? '#4ade80' : 
                        connectionStatus === 'connecting' ? '#fbbf24' : '#ef4444',
              animation: connectionStatus === 'connecting' ? 'pulse 2s infinite' : 'none'
            }} />
            <span style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>
              {connectionStatus === 'connected' ? 'Connected' :
               connectionStatus === 'connecting' ? 'Connecting...' : 'Disconnected'}
            </span>
            <div style={{
              padding: '0.25rem 0.75rem',
              background: 'rgba(255, 255, 255, 0.1)',
              borderRadius: '1rem',
              fontSize: '0.75rem',
              color: 'rgba(255, 255, 255, 0.8)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem'
            }}>
              <Users style={{ width: '0.875rem', height: '0.875rem' }} />
              {participantCount}
            </div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Volume2 style={{ width: '1rem', height: '1rem', color: 'rgba(255, 255, 255, 0.6)' }} />
            <span style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>
              {languages.find(l => l.code === targetLanguage)?.name}
            </span>
          </div>
        </div>
      </div>

      {/* Translation Display */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem'
      }}>
        {translationText ? (
          <div style={{
            width: '100%',
            maxWidth: '800px',
            textAlign: 'center'
          }}>
            {session?.settings?.show_original !== false && (
              <div style={{
                marginBottom: '2rem',
                padding: '1.5rem',
                background: 'rgba(255, 255, 255, 0.05)',
                backdropFilter: 'blur(10px)',
                borderRadius: '1rem',
                border: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <div style={{
                  fontSize: '0.75rem',
                  color: 'rgba(255, 255, 255, 0.5)',
                  marginBottom: '0.5rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em'
                }}>
                  Original
                </div>
                <div style={{
                  fontSize: '1.5rem',
                  color: 'rgba(255, 255, 255, 0.8)',
                  lineHeight: '1.6'
                }}>
                  {translationText.original}
                </div>
              </div>
            )}
            
            <div style={{
              padding: '2rem',
              background: 'linear-gradient(135deg, rgba(74, 222, 128, 0.1) 0%, rgba(34, 197, 94, 0.1) 100%)',
              backdropFilter: 'blur(10px)',
              borderRadius: '1rem',
              border: '1px solid rgba(74, 222, 128, 0.3)'
            }}>
              <div style={{
                fontSize: '0.75rem',
                color: 'rgba(74, 222, 128, 0.8)',
                marginBottom: '0.5rem',
                textTransform: 'uppercase',
                letterSpacing: '0.1em'
              }}>
                Translation
              </div>
              <div style={{
                fontSize: '2rem',
                color: 'white',
                fontWeight: '500',
                lineHeight: '1.5'
              }}>
                {translationText.translated}
              </div>
            </div>
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            color: 'rgba(255, 255, 255, 0.4)'
          }}>
            <CheckCircle style={{
              width: '3rem',
              height: '3rem',
              margin: '0 auto 1rem',
              color: '#4ade80'
            }} />
            <p style={{ fontSize: '1.125rem' }}>
              Waiting for speaker to start...
            </p>
            <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
              Translations will appear here in real-time
            </p>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  )
}
