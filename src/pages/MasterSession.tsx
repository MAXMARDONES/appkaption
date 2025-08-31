import React, { useState, useEffect } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { getMasterSessionByToken } from '../lib/supabase'
import { Mic, MicOff, Users, QrCode, Settings, Volume2, VolumeX } from 'lucide-react'
import QRCode from 'qrcode'
import io from 'socket.io-client'

interface MasterSessionProps {}

interface SessionData {
  id: string
  name: string
  description: string
  source_language: string
  target_language: string
  status: string
  join_code: string
  master_token: string
  qr_code_data: string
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

export default function MasterSession({}: MasterSessionProps) {
  const { joinCode } = useParams<{ joinCode: string }>()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  
  const [session, setSession] = useState<SessionData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [currentText, setCurrentText] = useState('')
  const [translatedText, setTranslatedText] = useState('')
  const [participantCount, setParticipantCount] = useState(0)
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null)
  const [showQR, setShowQR] = useState(false)
  const [socket, setSocket] = useState<any>(null)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    loadSession()
  }, [joinCode, token])

  const loadSession = async () => {
    console.log('🎤 [MASTER] Loading master session:', {
      joinCode,
      token: token ? '***PROVIDED***' : 'null',
      url: window.location.href,
      timestamp: new Date().toISOString()
    })
    
    try {
      if (!joinCode || !token) {
        console.error('❌ [MASTER] Invalid session URL - missing parameters:', {
          joinCode: !!joinCode,
          token: !!token
        })
        setError('Invalid session URL')
        return
      }

      console.log('📡 [MASTER] Fetching session data by master token...')
      const sessionData = await getMasterSessionByToken(token)
      
      console.log('✅ [MASTER] Master session data received:', {
        id: sessionData.id,
        name: sessionData.name,
        source_language: sessionData.source_language,
        target_language: sessionData.target_language,
        status: sessionData.status,
        join_code: sessionData.join_code,
        is_master_session: sessionData.is_master_session
      })
      
      setSession(sessionData)
      
      // Generate QR code for mobile joining
      console.log('🎨 [MASTER] Generating QR code for mobile joining...')
      await generateQRCode(sessionData)
      
      // Connect to WebSocket
      console.log('🔌 [MASTER] Connecting to WebSocket...')
      await connectToWebSocket(sessionData)
    } catch (err) {
      console.error('❌ [MASTER] Error loading master session:', {
        error: err.message,
        joinCode,
        token: token ? '***PROVIDED***' : 'null',
        stack: err.stack
      })
      setError('Session not found or invalid access token')
    } finally {
      setLoading(false)
    }
  }

  const connectToWebSocket = async (sessionData: SessionData) => {
    try {
      console.log('🔌 [MASTER] Initializing WebSocket connection...')
      
      const serverUrl = import.meta.env.PROD 
        ? window.location.origin 
        : 'http://localhost:3001'
      const newSocket = io(serverUrl, {
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        timeout: 20000
      })
      
      newSocket.on('connect', () => {
        console.log('✅ [MASTER] WebSocket connected:', newSocket.id)
        setIsConnected(true)
        
        // Join as master session
        // Master session has ONLY ONE target language (configured by admin)
        const targetLanguage = sessionData.target_language // Just one language
        newSocket.emit('join-master-session', {
          sessionId: sessionData.id,
          sourceLanguage: sessionData.source_language,
          targetLanguage // Single language, not array
        })
      })
      
      newSocket.on('master-session-ready', (data) => {
        console.log('🎤 [MASTER] Master session ready:', data)
      })
      
      newSocket.on('participant-joined', (data) => {
        console.log('👤 [MASTER] Participant joined:', data)
        setParticipantCount(data.participantCount)
      })
      
      newSocket.on('participant-left', (data) => {
        console.log('👋 [MASTER] Participant left:', data)
        setParticipantCount(data.participantCount)
      })
      
      newSocket.on('recording-started', (data) => {
        console.log('▶️ [MASTER] Recording started:', data)
      })
      
      newSocket.on('recording-stopped', (data) => {
        console.log('⏹️ [MASTER] Recording stopped:', data)
      })
      
      newSocket.on('disconnect', (reason) => {
        console.log('🔌 [MASTER] WebSocket disconnected:', reason)
        setIsConnected(false)
      })
      
      newSocket.on('reconnect', (attemptNumber) => {
        console.log('🔄 [MASTER] WebSocket reconnected after', attemptNumber, 'attempts')
        setIsConnected(true)
      })
      
      newSocket.on('connect_error', (error) => {
        console.error('❌ [MASTER] WebSocket connection error:', error)
      })
      
      setSocket(newSocket)
      
    } catch (err) {
      console.error('❌ [MASTER] Error connecting to WebSocket:', err)
    }
  }

  const generateQRCode = async (sessionData: SessionData) => {
    try {
      const mobileUrl = `${window.location.origin}/mobile/${sessionData.join_code}?qr=master_${Date.now()}`
      console.log('🎨 [MASTER] Generated mobile URL:', mobileUrl)
      
      const qrDataUrl = await QRCode.toDataURL(mobileUrl, {
        width: 300,
        margin: 2,
        color: {
          dark: '#1a202c',
          light: '#ffffff'
        }
      })
      setQrCodeUrl(qrDataUrl)
      console.log('✅ [MASTER] QR code generated successfully')
    } catch (err) {
      console.error('❌ [MASTER] Error generating QR code:', err)
    }
  }

  const toggleRecording = () => {
    console.log('🎤 [MASTER] Toggle recording:', { 
      currentState: isRecording, 
      willStart: !isRecording,
      socketConnected: isConnected,
      sessionId: session?.id 
    })
    
    if (!socket || !isConnected) {
      console.error('❌ [MASTER] Cannot toggle recording - WebSocket not connected')
      return
    }
    
    if (!isRecording) {
      // Start recording/streaming
      console.log('▶️ [MASTER] Starting recording/streaming...')
      setIsRecording(true)

      socket.emit('start-recording', { sessionId: session?.id })

      // Capture microphone and stream 16kHz PCM to backend
      const startMic = async () => {
        console.log('🎤 [MASTER] Requesting microphone access...')
        const stream = await navigator.mediaDevices.getUserMedia({ 
          audio: { 
            echoCancellation: true, 
            noiseSuppression: true,
            sampleRate: 16000,
            channelCount: 1
          } 
        })
        
        console.log('✅ [MASTER] Microphone access granted, creating AudioContext...')
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 })
        
        console.log('📡 [MASTER] Loading AudioWorklet module...')
        // Load AudioWorklet
        try {
          await audioContext.audioWorklet.addModule('/pcm-worklet.js')
          console.log('✅ [MASTER] AudioWorklet loaded successfully')
        } catch (e) {
          console.error('❌ [MASTER] Failed to load worklet', e)
          throw e
        }
        
        console.log('🔧 [MASTER] Creating audio processing pipeline...')
        const source = audioContext.createMediaStreamSource(stream)
        const worklet = new (window as any).AudioWorkletNode(audioContext, 'pcm-processor')
        
        console.log('🔗 [MASTER] Connecting audio nodes...')
        source.connect(worklet)

        const stop = () => {
          try { worklet.disconnect() } catch {}
          try { source.disconnect() } catch {}
          stream.getTracks().forEach(t => t.stop())
          try { audioContext.close() } catch {}
        }

        let chunkCount = 0
        let lastLogTime = 0
        
        worklet.port.onmessage = (event: MessageEvent) => {
          const buffer = event.data as ArrayBuffer
          chunkCount++
          
          // Log every 5 seconds
          if (Date.now() - lastLogTime > 5000) {
            console.log('🎵 [MASTER] Audio streaming status:', {
              chunksProcessed: chunkCount,
              currentBufferSize: buffer.byteLength,
              sessionId: session?.id,
              sourceLanguage: session?.source_language,
              targetLanguage: session?.target_language,
              timestamp: Date.now()
            })
            lastLogTime = Date.now()
          }
          
          socket.emit('audio-chunk', {
            sessionId: session?.id,
            sourceLanguage: session?.source_language,
            targetLanguage: session?.target_language,
            chunk: new Uint8Array(buffer)
          })
        }

        ;(window as any)._kaptionStop = stop
      }

      startMic().catch(err => console.error('❌ [MASTER] Mic error:', err))

      // Listen for translation updates from backend
      socket.on('translation-update', (data) => {
        // console.log('📝 [MASTER] Translation update received:', data)
        setCurrentText(data.originalText)
        if (data.targetLanguage === session?.target_language) setTranslatedText(data.translatedText)
      })

    } else {
      // Stop recording
      console.log('⏹️ [MASTER] Stopping recording/streaming...')
      setIsRecording(false)
      
      socket.emit('stop-recording', {
        sessionId: session?.id
      })
      
      // Remove translation listener
      socket.off('translation-update')
      
      // Stop microphone pipeline
      if ((window as any)._kaptionStop) {
        (window as any)._kaptionStop()
        ;(window as any)._kaptionStop = null
      }

      // Clear current text
      setCurrentText('')
      setTranslatedText('')
    }
  }

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1a202c 0%, #2d3748 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '4rem',
            height: '4rem',
            border: '3px solid rgba(255, 255, 255, 0.3)',
            borderTop: '3px solid white',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 1rem'
          }} />
          <p style={{ fontSize: '1.1rem' }}>Loading master session...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1a202c 0%, #2d3748 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white'
      }}>
        <div style={{ textAlign: 'center', maxWidth: '400px', padding: '2rem' }}>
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
          <h2 style={{ fontSize: '1.5rem', fontWeight: '600', marginBottom: '0.5rem' }}>
            Access Denied
          </h2>
          <p style={{ color: 'rgba(255, 255, 255, 0.7)' }}>{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #1a202c 0%, #2d3748 100%)',
      color: 'white'
    }}>
      {/* Header */}
      <div style={{
        padding: '1rem 2rem',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', margin: 0 }}>
            {session?.name}
          </h1>
          <p style={{ color: 'rgba(255, 255, 255, 0.7)', margin: '0.25rem 0 0 0' }}>
            Master Session • {LANGUAGES[session?.source_language || 'en']} → {LANGUAGES[session?.target_language || 'es']}
          </p>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={20} />
            <span>{participantCount} attendees</span>
          </div>
          
          <button
            onClick={() => setShowQR(!showQR)}
            style={{
              padding: '0.5rem',
              background: showQR ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255, 255, 255, 0.1)',
              border: 'none',
              borderRadius: '0.5rem',
              color: showQR ? '#22c55e' : 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <QrCode size={20} />
            {showQR ? 'Hide QR' : 'Show QR'}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', height: 'calc(100vh - 80px)' }}>
        {/* Main Content */}
        <div style={{ flex: 1, padding: '2rem' }}>
          {/* Translation Display */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.95)',
            borderRadius: '1rem',
            padding: '2rem',
            marginBottom: '2rem',
            minHeight: '60vh',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            color: '#1a202c'
          }}>
            {currentText ? (
              <div>
                <div style={{ marginBottom: '2rem' }}>
                  <p style={{
                    fontSize: '0.9rem',
                    color: '#718096',
                    marginBottom: '1rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Live Speech ({LANGUAGES[session?.source_language || 'en']})
                  </p>
                  <p style={{
                    fontSize: '1.8rem',
                    lineHeight: '1.4',
                    fontWeight: '300'
                  }}>
                    {currentText}
                  </p>
                </div>
                
                {translatedText && (
                  <div style={{
                    borderTop: '2px solid #e2e8f0',
                    paddingTop: '2rem'
                  }}>
                    <p style={{
                      fontSize: '0.9rem',
                      color: '#718096',
                      marginBottom: '1rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em'
                    }}>
                      Live Translation ({LANGUAGES[session?.target_language || 'es']})
                    </p>
                    <p style={{
                      fontSize: '2.2rem',
                      lineHeight: '1.3',
                      fontWeight: '600',
                      color: '#2d3748'
                    }}>
                      {translatedText}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  width: '4rem',
                  height: '4rem',
                  background: isRecording ? '#22c55e' : '#cbd5e0',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1rem'
                }}>
                  {isRecording ? (
                    <Mic style={{ width: '2rem', height: '2rem', color: 'white' }} />
                  ) : (
                    <MicOff style={{ width: '2rem', height: '2rem', color: '#718096' }} />
                  )}
                </div>
                <p style={{ fontSize: '1.2rem', color: '#718096' }}>
                  {isRecording ? 'Listening for speech...' : 'Click the microphone to start'}
                </p>
              </div>
            )}
          </div>

          {/* Controls */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1rem'
          }}>
            <button
              onClick={() => setIsMuted(!isMuted)}
              style={{
                padding: '1rem',
                background: isMuted ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255, 255, 255, 0.1)',
                border: 'none',
                borderRadius: '0.5rem',
                color: isMuted ? '#ef4444' : 'white',
                cursor: 'pointer'
              }}
            >
              {isMuted ? <VolumeX size={24} /> : <Volume2 size={24} />}
            </button>

            <button
              onClick={toggleRecording}
              style={{
                padding: '1.5rem',
                background: isRecording 
                  ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'
                  : 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                border: 'none',
                borderRadius: '50%',
                color: 'white',
                cursor: 'pointer',
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
                transition: 'all 0.2s ease'
              }}
            >
              {isRecording ? <MicOff size={32} /> : <Mic size={32} />}
            </button>

            <button
              style={{
                padding: '1rem',
                background: 'rgba(255, 255, 255, 0.1)',
                border: 'none',
                borderRadius: '0.5rem',
                color: 'white',
                cursor: 'pointer'
              }}
            >
              <Settings size={24} />
            </button>
          </div>
        </div>

        {/* QR Code Sidebar */}
        {showQR && (
          <div style={{
            width: '350px',
            background: 'rgba(255, 255, 255, 0.95)',
            padding: '2rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#1a202c'
          }}>
            <h3 style={{ fontSize: '1.3rem', fontWeight: '600', marginBottom: '1rem', textAlign: 'center' }}>
              Join on Mobile
            </h3>
            
            {qrCodeUrl && (
              <div style={{
                background: 'white',
                padding: '1rem',
                borderRadius: '1rem',
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1)',
                marginBottom: '1rem'
              }}>
                <img 
                  src={qrCodeUrl} 
                  alt="QR Code" 
                  style={{ width: '250px', height: '250px', display: 'block' }}
                />
              </div>
            )}
            
            <p style={{ 
              textAlign: 'center', 
              color: '#718096', 
              fontSize: '0.9rem',
              lineHeight: '1.5'
            }}>
              Scan this QR code with your phone to follow along in your preferred language
            </p>
            
            <div style={{
              marginTop: '2rem',
              padding: '1rem',
              background: '#f7fafc',
              borderRadius: '0.5rem',
              width: '100%'
            }}>
              <p style={{ fontSize: '0.8rem', color: '#4a5568', marginBottom: '0.5rem' }}>
                Mobile URL:
              </p>
              <code style={{
                fontSize: '0.7rem',
                color: '#2d3748',
                wordBreak: 'break-all',
                background: 'white',
                padding: '0.5rem',
                borderRadius: '0.25rem',
                display: 'block'
              }}>
                {window.location.origin}/mobile/{session?.join_code}
              </code>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
