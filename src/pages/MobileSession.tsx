import React, { useState, useEffect } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { getSessionByJoinCode, recordQRScan } from '../lib/supabase'
import { Loader2, Globe, Volume2, VolumeX } from 'lucide-react'
import io from 'socket.io-client'

interface MobileSessionProps {}

interface SessionData {
  id: string
  name: string
  description: string
  source_language: string
  target_language: string
  status: string
  join_code: string
}

const LANGUAGES = {
  'en': 'English',
  'es': 'Spanish',
  'fr': 'French',
  'de': 'German',
  'it': 'Italian',
  'pt': 'Portuguese',
  'zh': 'Chinese',
  'ja': 'Japanese',
  'ko': 'Korean',
  'ar': 'Arabic',
  'ru': 'Russian',
  'hi': 'Hindi'
}

export default function MobileSession({}: MobileSessionProps) {
  const { joinCode } = useParams<{ joinCode: string }>()
  const [searchParams] = useSearchParams()
  const qrId = searchParams.get('qr')
  
  const [session, setSession] = useState<SessionData | null>(null)
  const [selectedLanguage, setSelectedLanguage] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [currentText, setCurrentText] = useState('')
  const [translatedText, setTranslatedText] = useState('')
  const [isMuted, setIsMuted] = useState(false)
  const [socket, setSocket] = useState<any>(null)
  const [socketConnected, setSocketConnected] = useState(false)

  useEffect(() => {
    loadSession()
  }, [joinCode])

  useEffect(() => {
    if (session && qrId) {
      // Record QR scan for analytics
      recordQRScan(session.id, qrId, navigator.userAgent).catch(console.error)
    }
  }, [session, qrId])

  const loadSession = async () => {
    console.log('📱 [MOBILE] Loading session:', {
      joinCode,
      qrId,
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString()
    })
    
    try {
      if (!joinCode) {
        console.error('❌ [MOBILE] Invalid session code - joinCode is missing')
        setError('Invalid session code')
        return
      }

      console.log('📡 [MOBILE] Fetching session data from Supabase...')
      const sessionData = await getSessionByJoinCode(joinCode)
      
      console.log('✅ [MOBILE] Session data received:', {
        id: sessionData.id,
        name: sessionData.name,
        source_language: sessionData.source_language,
        target_language: sessionData.target_language,
        status: sessionData.status,
        join_code: sessionData.join_code
      })
      
      setSession(sessionData)
      
      // Set default target language (different from session's target)
      let defaultLang = 'en'
      if (sessionData.target_language !== 'en') {
        defaultLang = 'en'
      } else {
        defaultLang = 'es'
      }
      
      console.log('🌐 [MOBILE] Setting default target language:', {
        sessionTargetLang: sessionData.target_language,
        selectedDefaultLang: defaultLang
      })
      
      setSelectedLanguage(defaultLang)
    } catch (err) {
      console.error('❌ [MOBILE] Error loading session:', {
        error: err.message,
        joinCode,
        qrId,
        stack: err.stack
      })
      setError('Session not found or has ended')
    } finally {
      setLoading(false)
    }
  }

  const connectToSession = () => {
    console.log('🔗 [MOBILE] Connecting to session:', {
      selectedLanguage,
      sessionId: session?.id,
      sessionName: session?.name,
      timestamp: new Date().toISOString()
    })
    
    if (!selectedLanguage || !session) {
      console.error('❌ [MOBILE] Cannot connect - missing data:', {
        selectedLanguage,
        hasSession: !!session
      })
      return
    }
    
    // Connect to WebSocket
    console.log('🔌 [MOBILE] Connecting to WebSocket...')
    const serverUrl = import.meta.env.PROD 
      ? window.location.origin 
      : 'http://localhost:3001'
    const newSocket = io(serverUrl, {
      transports: ['websocket']
    })
    
    newSocket.on('connect', () => {
      console.log('✅ [MOBILE] WebSocket connected:', newSocket.id)
      setSocketConnected(true)
      
      // Join mobile session
      newSocket.emit('join-mobile-session', {
        sessionId: session.id,
        targetLanguage: selectedLanguage,
        sourceLanguage: session.source_language,
        deviceId: `mobile_${Date.now()}`,
        qrId
      })
    })
    
    newSocket.on('mobile-session-ready', (data) => {
      console.log('📱 [MOBILE] Mobile session ready:', data)
      setIsConnected(true)
    })
    
    newSocket.on('translation-update', (data) => {
      console.log('📝 [MOBILE] Translation update received:', {
        originalText: data.originalText,
        translatedText: data.translatedText,
        targetLanguage: data.targetLanguage,
        selectedLanguage,
        matches: data.targetLanguage === selectedLanguage
      })
      
      // Show translations for our selected language
      if (data.targetLanguage === selectedLanguage) {
        console.log('✅ [MOBILE] Displaying translation:', data.originalText, '→', data.translatedText)
        setCurrentText(data.originalText)
        setTranslatedText(data.translatedText)
      } else {
        console.log('⚠️ [MOBILE] Skipping translation - language mismatch:', {
          received: data.targetLanguage,
          expected: selectedLanguage
        })
      }
    })
    
    newSocket.on('session-started', (data) => {
      console.log('▶️ [MOBILE] Session started:', data)
    })
    
    newSocket.on('session-stopped', (data) => {
      console.log('⏹️ [MOBILE] Session stopped:', data)
      setCurrentText('')
      setTranslatedText('')
    })
    
    newSocket.on('master-disconnected', (data) => {
      console.log('🎤 [MOBILE] Master disconnected:', data)
      setCurrentText('')
      setTranslatedText('')
      // Could show a "Session ended" message
    })
    
    newSocket.on('disconnect', () => {
      console.log('🔌 [MOBILE] WebSocket disconnected')
      setSocketConnected(false)
      setIsConnected(false)
    })
    
    setSocket(newSocket)
    
    console.log('🎉 [MOBILE] WebSocket connection initiated for language:', selectedLanguage)
  }

  const getTranslation = (text: string, targetLang: string): string => {
    // Mock translation logic - in production this would come from Azure
    const translations: Record<string, Record<string, string>> = {
      "Welcome to our presentation": {
        es: "Bienvenidos a nuestra presentación",
        fr: "Bienvenue à notre présentation",
        de: "Willkommen zu unserer Präsentation"
      },
      "Today we'll discuss innovation": {
        es: "Hoy discutiremos sobre innovación",
        fr: "Aujourd'hui nous discuterons d'innovation",
        de: "Heute werden wir über Innovation sprechen"
      },
      "Thank you for joining us": {
        es: "Gracias por acompañarnos",
        fr: "Merci de nous avoir rejoint",
        de: "Danke, dass Sie zu uns gekommen sind"
      }
    }
    
    return translations[text]?.[targetLang] || text
  }

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '1rem',
          padding: '2rem',
          textAlign: 'center',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
        }}>
          <Loader2 style={{ width: '3rem', height: '3rem', animation: 'spin 1s linear infinite', color: '#667eea', marginBottom: '1rem' }} />
          <p style={{ fontSize: '1.1rem', color: '#4a5568' }}>Loading session...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '1rem',
          padding: '2rem',
          textAlign: 'center',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
        }}>
          <div style={{
            width: '4rem',
            height: '4rem',
            background: '#fed7d7',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1rem'
          }}>
            <span style={{ fontSize: '2rem' }}>⚠️</span>
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '600', marginBottom: '0.5rem', color: '#2d3748' }}>
            Session Not Found
          </h2>
          <p style={{ color: '#718096' }}>{error}</p>
        </div>
      </div>
    )
  }

  if (!isConnected) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '1rem',
          padding: '2rem',
          width: '100%',
          maxWidth: '400px',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{
              width: '4rem',
              height: '4rem',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem'
            }}>
              <Globe style={{ width: '2rem', height: '2rem', color: 'white' }} />
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.5rem', color: '#2d3748' }}>
              {session?.name}
            </h1>
            {session?.description && (
              <p style={{ color: '#718096', fontSize: '0.9rem' }}>{session.description}</p>
            )}
          </div>

          <div style={{ marginBottom: '2rem' }}>
            <label style={{
              display: 'block',
              fontSize: '0.9rem',
              fontWeight: '600',
              color: '#4a5568',
              marginBottom: '0.5rem'
            }}>
              Select your preferred language:
            </label>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '2px solid #e2e8f0',
                borderRadius: '0.5rem',
                fontSize: '1rem',
                background: 'white',
                color: '#2d3748'
              }}
            >
              <option value="">Choose language...</option>
              {Object.entries(LANGUAGES)
                .filter(([code]) => code !== session?.source_language)
                .map(([code, name]) => (
                  <option key={code} value={code}>{name}</option>
                ))}
            </select>
          </div>

          <button
            onClick={connectToSession}
            disabled={!selectedLanguage}
            style={{
              width: '100%',
              padding: '1rem',
              background: selectedLanguage 
                ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' 
                : '#cbd5e0',
              border: 'none',
              borderRadius: '0.5rem',
              color: 'white',
              fontSize: '1rem',
              fontWeight: '600',
              cursor: selectedLanguage ? 'pointer' : 'not-allowed',
              transition: 'all 0.2s ease'
            }}
          >
            Join Session
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #1a202c 0%, #2d3748 100%)',
      padding: '1rem'
    }}>
      {/* Header */}
      <div style={{
        background: 'rgba(255, 255, 255, 0.1)',
        borderRadius: '1rem',
        padding: '1rem',
        marginBottom: '1rem',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div>
          <h1 style={{ fontSize: '1.2rem', fontWeight: '600', color: 'white', margin: 0 }}>
            {session?.name}
          </h1>
          <p style={{ fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.7)', margin: '0.25rem 0 0 0' }}>
            {LANGUAGES[selectedLanguage]} • Live Translation
          </p>
        </div>
        <button
          onClick={() => setIsMuted(!isMuted)}
          style={{
            padding: '0.5rem',
            background: isMuted ? 'rgba(239, 68, 68, 0.2)' : 'rgba(34, 197, 94, 0.2)',
            border: 'none',
            borderRadius: '0.5rem',
            color: isMuted ? '#ef4444' : '#22c55e',
            cursor: 'pointer'
          }}
        >
          {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>

      {/* Translation Display */}
      <div style={{
        background: 'rgba(255, 255, 255, 0.95)',
        borderRadius: '1rem',
        padding: '2rem',
        backdropFilter: 'blur(10px)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center'
      }}>
        {translatedText ? (
          <div>
            <div style={{ marginBottom: '2rem' }}>
              <p style={{
                fontSize: '0.8rem',
                color: '#718096',
                marginBottom: '0.5rem',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>
                Original ({LANGUAGES[session?.source_language || 'en']})
              </p>
              <p style={{
                fontSize: '1.1rem',
                color: '#4a5568',
                lineHeight: '1.5',
                fontStyle: 'italic'
              }}>
                {currentText}
              </p>
            </div>
            <div>
              <p style={{
                fontSize: '0.8rem',
                color: '#718096',
                marginBottom: '0.5rem',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>
                Translation ({LANGUAGES[selectedLanguage]})
              </p>
              <p style={{
                fontSize: '1.5rem',
                color: '#1a202c',
                lineHeight: '1.4',
                fontWeight: '600'
              }}>
                {translatedText}
              </p>
            </div>
          </div>
        ) : (
          <div style={{ textAlign: 'center' }}>
            <Loader2 style={{ 
              width: '2rem', 
              height: '2rem', 
              animation: 'spin 1s linear infinite', 
              color: '#667eea', 
              marginBottom: '1rem' 
            }} />
            <p style={{ fontSize: '1.1rem', color: '#718096' }}>
              Waiting for audio from presenter...
            </p>
          </div>
        )}
      </div>

      {/* Connection Status */}
      <div style={{
        position: 'fixed',
        bottom: '1rem',
        left: '1rem',
        right: '1rem',
        background: 'rgba(34, 197, 94, 0.9)',
        borderRadius: '0.5rem',
        padding: '0.75rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backdropFilter: 'blur(10px)'
      }}>
        <div style={{
          width: '0.5rem',
          height: '0.5rem',
          background: '#22c55e',
          borderRadius: '50%',
          marginRight: '0.5rem',
          animation: 'pulse 2s infinite'
        }} />
        <span style={{ color: 'white', fontSize: '0.9rem', fontWeight: '500' }}>
          Connected to live session
        </span>
      </div>
    </div>
  )
}
