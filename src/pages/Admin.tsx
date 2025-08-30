import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { 
  getUserSessions, 
  getUserUsageStats, 
  createSession,
  getUserTemplates,
  createTemplate,
  type TranslationSession,
  type SessionTemplate,
  type UsageLog
} from '../lib/supabase'
import {
  LogOut,
  Plus,
  Play,
  Pause,
  Clock,
  Users,
  Globe,
  Settings,
  BarChart3,
  Calendar,
  ChevronRight,
  Copy,
  QrCode,
  Trash2,
  Edit,
  Save,
  X,
  CheckCircle,
  AlertCircle,
  Loader2
} from 'lucide-react'
import QRCode from 'qrcode'
import { generateQRData } from '../lib/supabase'

interface SessionFormData {
  name: string
  description: string
  source_language: string
  target_language: string
  scheduled_at: string
  max_participants: number
  settings: Record<string, any>
}

export default function Admin() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  
  const [sessions, setSessions] = useState<TranslationSession[]>([])
  const [templates, setTemplates] = useState<SessionTemplate[]>([])
  const [usageStats, setUsageStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'sessions' | 'templates' | 'usage'>('sessions')
  const [showNewSessionModal, setShowNewSessionModal] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<SessionTemplate | null>(null)
  const [sessionForm, setSessionForm] = useState<SessionFormData>({
    name: '',
    description: '',
    source_language: 'en',
    target_language: 'es',
    scheduled_at: '', // Will be converted to null when creating session
    max_participants: 100,
    settings: {}
  })

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }
    loadData()
  }, [user, navigate])

  const loadData = async () => {
    setLoading(true)
    try {
      const [sessionsData, templatesData, statsData] = await Promise.all([
        getUserSessions(),
        getUserTemplates(),
        getUserUsageStats()
      ])
      setSessions(sessionsData || [])
      setTemplates(templatesData || [])
      setUsageStats(statsData)
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSession = async () => {
    try {
      // Clean up the session form data
      const sessionData = {
        ...sessionForm,
        status: 'draft',
        // Convert empty scheduled_at to null
        scheduled_at: sessionForm.scheduled_at || null
      }
      
      const newSession = await createSession(sessionData)
      
      // Generate QR code
      const joinUrl = `${window.location.origin}/join/${newSession.join_code}`
      const qrDataUrl = await QRCode.toDataURL(joinUrl, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      })
      
      // Update session with QR code
      // Note: In production, you'd update this via Supabase
      newSession.qr_code = qrDataUrl
      
      setSessions([newSession, ...sessions])
      setShowNewSessionModal(false)
      resetSessionForm()
    } catch (error) {
      console.error('Error creating session:', error)
    }
  }

  const handleStartSession = async (sessionId: string) => {
    // Navigate to main app with session active
    navigate('/', { state: { sessionId, isHost: true } })
  }

  const handleGenerateQR = async (session: any) => {
    console.log('🚀 [ADMIN] Starting QR generation for session:', {
      sessionId: session.id,
      sessionName: session.name,
      joinCode: session.join_code,
      masterToken: session.master_token,
      baseUrl: window.location.origin
    })
    
    try {
      console.log('📡 [ADMIN] Calling generateQRData function...')
      const qrData = await generateQRData(session.id, window.location.origin)
      
      console.log('✅ [ADMIN] QR Data received:', {
        qrIdentifier: qrData.qr_identifier,
        mobileUrl: qrData.mobile_url,
        masterUrl: qrData.master_url
      })
      
      console.log('🎨 [ADMIN] Generating QR code image...')
      // Generate QR code image
      const qrDataUrl = await QRCode.toDataURL(qrData.mobile_url, {
        width: 300,
        margin: 2,
        color: {
          dark: '#1a202c',
          light: '#ffffff'
        }
      })
      
      console.log('✅ [ADMIN] QR code image generated, length:', qrDataUrl.length)
      
      // Update session with QR data
      const updatedSessions = sessions.map(s => 
        s.id === session.id 
          ? { ...s, qr_code: qrDataUrl, mobile_url: qrData.mobile_url, master_url: qrData.master_url }
          : s
      )
      setSessions(updatedSessions)
      
      console.log('🎉 [ADMIN] Session updated with QR data. Updated sessions count:', updatedSessions.length)
      console.log('📋 [ADMIN] Complete QR generation result:', {
        success: true,
        sessionId: session.id,
        qrIdentifier: qrData.qr_identifier,
        mobileUrl: qrData.mobile_url,
        masterUrl: qrData.master_url,
        qrCodeGenerated: !!qrDataUrl
      })
    } catch (error) {
      console.error('❌ [ADMIN] Error generating QR:', {
        error: error.message,
        stack: error.stack,
        sessionId: session.id,
        sessionName: session.name
      })
    }
  }

  const handleStartMasterSession = (session: any) => {
    if (session.master_url) {
      window.open(session.master_url, '_blank')
    } else {
      console.error('Master URL not available')
    }
  }

  const resetSessionForm = () => {
    setSessionForm({
      name: '',
      description: '',
      source_language: 'en',
      target_language: 'es',
      scheduled_at: '', // Will be converted to null when creating session
      max_participants: 100,
      settings: {}
    })
    setSelectedTemplate(null)
  }

  const applyTemplate = (template: SessionTemplate) => {
    setSelectedTemplate(template)
    setSessionForm(prev => ({
      ...prev,
      name: template.name,
      description: template.description || '',
      source_language: template.settings.source_language || 'en',
      target_language: template.settings.target_language || 'es',
      settings: template.settings
    }))
  }

  const formatHours = (hours: number) => {
    return hours.toFixed(2)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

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

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0f1c 0%, #1a2332 100%)',
      color: 'white'
    }}>
      {/* Header */}
      <header style={{
        background: 'rgba(0, 0, 0, 0.3)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        padding: '1rem 2rem',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          maxWidth: '1400px',
          margin: '0 auto'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
            <h1 style={{
              fontSize: '1.5rem',
              fontWeight: 'bold',
              background: 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Kaption.live Admin
            </h1>
            
            {/* Usage Stats Badge */}
            {usageStats && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem 1rem',
                background: 'rgba(74, 222, 128, 0.1)',
                borderRadius: '2rem',
                border: '1px solid rgba(74, 222, 128, 0.3)'
              }}>
                <Clock style={{ width: '1rem', height: '1rem', color: '#4ade80' }} />
                <span style={{ fontSize: '0.875rem', color: '#4ade80', fontWeight: '600' }}>
                  {formatHours(usageStats.hoursRemaining)} hours remaining
                </span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.6)' }}>
              {user?.email}
            </span>
            <button
              onClick={() => signOut().then(() => navigate('/login'))}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem 1rem',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '0.5rem',
                color: '#f87171',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'
              }}
            >
              <LogOut style={{ width: '1rem', height: '1rem' }} />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{
        maxWidth: '1400px',
        margin: '0 auto',
        padding: '2rem'
      }}>
        {/* Tabs */}
        <div style={{
          display: 'flex',
          gap: '1rem',
          marginBottom: '2rem',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          paddingBottom: '1rem'
        }}>
          <button
            onClick={() => setActiveTab('sessions')}
            style={{
              padding: '0.75rem 1.5rem',
              background: activeTab === 'sessions' ? 'rgba(74, 222, 128, 0.2)' : 'transparent',
              border: 'none',
              borderRadius: '0.5rem',
              color: activeTab === 'sessions' ? '#4ade80' : 'rgba(255, 255, 255, 0.6)',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <Calendar style={{ width: '1rem', height: '1rem' }} />
            Sessions
          </button>
          
          <button
            onClick={() => setActiveTab('templates')}
            style={{
              padding: '0.75rem 1.5rem',
              background: activeTab === 'templates' ? 'rgba(74, 222, 128, 0.2)' : 'transparent',
              border: 'none',
              borderRadius: '0.5rem',
              color: activeTab === 'templates' ? '#4ade80' : 'rgba(255, 255, 255, 0.6)',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <Settings style={{ width: '1rem', height: '1rem' }} />
            Templates
          </button>
          
          <button
            onClick={() => setActiveTab('usage')}
            style={{
              padding: '0.75rem 1.5rem',
              background: activeTab === 'usage' ? 'rgba(74, 222, 128, 0.2)' : 'transparent',
              border: 'none',
              borderRadius: '0.5rem',
              color: activeTab === 'usage' ? '#4ade80' : 'rgba(255, 255, 255, 0.6)',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <BarChart3 style={{ width: '1rem', height: '1rem' }} />
            Usage
          </button>
        </div>

        {/* Sessions Tab */}
        {activeTab === 'sessions' && (
          <div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: '600' }}>Translation Sessions</h2>
              <button
                onClick={() => setShowNewSessionModal(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem 1.5rem',
                  background: 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',
                  border: 'none',
                  borderRadius: '0.5rem',
                  color: 'black',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = '0 10px 20px rgba(74, 222, 128, 0.3)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = 'none'
                }}
              >
                <Plus style={{ width: '1.25rem', height: '1.25rem' }} />
                New Session
              </button>
            </div>

            {/* Sessions Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
              gap: '1.5rem'
            }}>
              {sessions.map((session) => (
                <div
                  key={session.id}
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    backdropFilter: 'blur(10px)',
                    borderRadius: '1rem',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    padding: '1.5rem',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'
                    e.currentTarget.style.transform = 'translateY(-4px)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'
                    e.currentTarget.style.transform = 'translateY(0)'
                  }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'start',
                    marginBottom: '1rem'
                  }}>
                    <div>
                      <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '0.25rem' }}>
                        {session.name}
                      </h3>
                      <p style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.6)' }}>
                        {session.description}
                      </p>
                    </div>
                    <div style={{
                      padding: '0.25rem 0.75rem',
                      borderRadius: '1rem',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      background: session.status === 'active' 
                        ? 'rgba(74, 222, 128, 0.2)' 
                        : session.status === 'scheduled'
                        ? 'rgba(251, 191, 36, 0.2)'
                        : 'rgba(156, 163, 175, 0.2)',
                      color: session.status === 'active'
                        ? '#4ade80'
                        : session.status === 'scheduled'
                        ? '#fbbf24'
                        : '#9ca3af'
                    }}>
                      {session.status.toUpperCase()}
                    </div>
                  </div>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '0.75rem',
                    marginBottom: '1rem',
                    fontSize: '0.875rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Globe style={{ width: '1rem', height: '1rem', color: 'rgba(255, 255, 255, 0.4)' }} />
                      <span style={{ color: 'rgba(255, 255, 255, 0.8)' }}>
                        {session.source_language} → {session.target_language}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Users style={{ width: '1rem', height: '1rem', color: 'rgba(255, 255, 255, 0.4)' }} />
                      <span style={{ color: 'rgba(255, 255, 255, 0.8)' }}>
                        Max {session.max_participants}
                      </span>
                    </div>
                  </div>

                  {session.join_code && (
                    <div style={{
                      padding: '0.75rem',
                      background: 'rgba(0, 0, 0, 0.3)',
                      borderRadius: '0.5rem',
                      marginBottom: '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <div>
                        <div style={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.5)', marginBottom: '0.25rem' }}>
                          Join Code
                        </div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 'bold', letterSpacing: '0.1em' }}>
                          {session.join_code}
                        </div>
                      </div>
                      <button
                        onClick={() => navigator.clipboard.writeText(session.join_code!)}
                        style={{
                          padding: '0.5rem',
                          background: 'rgba(255, 255, 255, 0.1)',
                          border: 'none',
                          borderRadius: '0.25rem',
                          color: 'white',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'
                        }}
                      >
                        <Copy style={{ width: '1rem', height: '1rem' }} />
                      </button>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                    <button
                      onClick={() => handleStartMasterSession(session)}
                      style={{
                        flex: 1,
                        padding: '0.75rem',
                        background: 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',
                        border: 'none',
                        borderRadius: '0.5rem',
                        color: 'black',
                        fontWeight: '600',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'scale(1.05)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)'
                      }}
                    >
                      <Play style={{ width: '1rem', height: '1rem' }} />
                      Start Master
                    </button>
                    
                    <button
                      onClick={() => handleGenerateQR(session)}
                      style={{
                        padding: '0.75rem',
                        background: session.qr_code ? 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)' : 'rgba(255, 255, 255, 0.1)',
                        border: 'none',
                        borderRadius: '0.5rem',
                        color: 'white',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = session.qr_code ? 'linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%)' : 'rgba(255, 255, 255, 0.2)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = session.qr_code ? 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)' : 'rgba(255, 255, 255, 0.1)'
                      }}
                    >
                      <QrCode style={{ width: '1rem', height: '1rem' }} />
                    </button>
                  </div>

                  {/* QR Code and URLs Display */}
                  {session.qr_code && (
                    <div style={{
                      padding: '1rem',
                      background: 'rgba(0, 0, 0, 0.2)',
                      borderRadius: '0.5rem',
                      marginBottom: '1rem'
                    }}>
                      <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ marginBottom: '0.75rem' }}>
                            <div style={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.5)', marginBottom: '0.25rem' }}>
                              Master Session URL
                            </div>
                            <div style={{
                              fontSize: '0.8rem',
                              color: 'rgba(255, 255, 255, 0.8)',
                              wordBreak: 'break-all',
                              background: 'rgba(0, 0, 0, 0.3)',
                              padding: '0.5rem',
                              borderRadius: '0.25rem'
                            }}>
                              {session.master_url || 'Generating...'}
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.5)', marginBottom: '0.25rem' }}>
                              Mobile Join URL
                            </div>
                            <div style={{
                              fontSize: '0.8rem',
                              color: 'rgba(255, 255, 255, 0.8)',
                              wordBreak: 'break-all',
                              background: 'rgba(0, 0, 0, 0.3)',
                              padding: '0.5rem',
                              borderRadius: '0.25rem'
                            }}>
                              {session.mobile_url || 'Generating...'}
                            </div>
                          </div>
                        </div>
                        <div style={{
                          background: 'white',
                          padding: '0.5rem',
                          borderRadius: '0.5rem'
                        }}>
                          <img 
                            src={session.qr_code} 
                            alt="QR Code" 
                            style={{ width: '100px', height: '100px', display: 'block' }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Templates Tab */}
        {activeTab === 'templates' && (
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '600', marginBottom: '1.5rem' }}>
              Session Templates
            </h2>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: '1rem'
            }}>
              {templates.map((template) => (
                <div
                  key={template.id}
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    borderRadius: '0.75rem',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    padding: '1.25rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                  onClick={() => applyTemplate(template)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'
                    e.currentTarget.style.borderColor = 'rgba(74, 222, 128, 0.5)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)'
                  }}
                >
                  <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '0.5rem' }}>
                    {template.name}
                  </h3>
                  <p style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.6)' }}>
                    {template.description}
                  </p>
                  {template.is_default && (
                    <span style={{
                      display: 'inline-block',
                      marginTop: '0.5rem',
                      padding: '0.25rem 0.5rem',
                      background: 'rgba(74, 222, 128, 0.2)',
                      borderRadius: '0.25rem',
                      fontSize: '0.75rem',
                      color: '#4ade80'
                    }}>
                      DEFAULT
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Usage Tab */}
        {activeTab === 'usage' && usageStats && (
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '600', marginBottom: '1.5rem' }}>
              Usage Statistics
            </h2>
            
            {/* Stats Cards */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '1.5rem',
              marginBottom: '2rem'
            }}>
              <div style={{
                background: 'linear-gradient(135deg, rgba(74, 222, 128, 0.1) 0%, rgba(34, 197, 94, 0.1) 100%)',
                borderRadius: '1rem',
                border: '1px solid rgba(74, 222, 128, 0.3)',
                padding: '1.5rem'
              }}>
                <div style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.6)', marginBottom: '0.5rem' }}>
                  Hours Remaining
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#4ade80' }}>
                  {formatHours(usageStats.hoursRemaining)}
                </div>
              </div>
              
              <div style={{
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '1rem',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                padding: '1.5rem'
              }}>
                <div style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.6)', marginBottom: '0.5rem' }}>
                  Hours Purchased
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                  {formatHours(usageStats.hoursPurchased)}
                </div>
              </div>
              
              <div style={{
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '1rem',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                padding: '1.5rem'
              }}>
                <div style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.6)', marginBottom: '0.5rem' }}>
                  Hours Used
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                  {formatHours(usageStats.hoursUsed)}
                </div>
              </div>
            </div>

            {/* Recent Usage Logs */}
            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
              Recent Usage
            </h3>
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '1rem',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              overflow: 'hidden'
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)' }}>
                    <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.6)' }}>
                      Date
                    </th>
                    <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.6)' }}>
                      Session
                    </th>
                    <th style={{ padding: '1rem', textAlign: 'right', fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.6)' }}>
                      Hours
                    </th>
                    <th style={{ padding: '1rem', textAlign: 'right', fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.6)' }}>
                      Characters
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {usageStats.recentLogs.map((log: UsageLog) => (
                    <tr key={log.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '1rem', fontSize: '0.875rem' }}>
                        {formatDate(log.created_at)}
                      </td>
                      <td style={{ padding: '1rem', fontSize: '0.875rem' }}>
                        {log.session_id ? 'Session' : 'Direct'}
                      </td>
                      <td style={{ padding: '1rem', textAlign: 'right', fontSize: '0.875rem' }}>
                        {formatHours(log.hours_consumed)}
                      </td>
                      <td style={{ padding: '1rem', textAlign: 'right', fontSize: '0.875rem' }}>
                        {log.characters_processed.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* New Session Modal */}
      {showNewSessionModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '2rem'
        }}>
          <div style={{
            width: '100%',
            maxWidth: '600px',
            background: '#0f172a',
            borderRadius: '1rem',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            padding: '2rem',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: '600' }}>New Translation Session</h2>
              <button
                onClick={() => {
                  setShowNewSessionModal(false)
                  resetSessionForm()
                }}
                style={{
                  padding: '0.5rem',
                  background: 'transparent',
                  border: 'none',
                  color: 'rgba(255, 255, 255, 0.6)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'white'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'rgba(255, 255, 255, 0.6)'
                }}
              >
                <X style={{ width: '1.5rem', height: '1.5rem' }} />
              </button>
            </div>

            {/* Templates Selection */}
            {templates.length > 0 && (
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>
                  Use Template
                </label>
                <select
                  onChange={(e) => {
                    const template = templates.find(t => t.id === e.target.value)
                    if (template) applyTemplate(template)
                  }}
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
                  <option value="" style={{ background: '#0f172a' }}>Select a template...</option>
                  {templates.map(template => (
                    <option key={template.id} value={template.id} style={{ background: '#0f172a' }}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Form Fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>
                  Session Name
                </label>
                <input
                  type="text"
                  value={sessionForm.name}
                  onChange={(e) => setSessionForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Morning Keynote"
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '0.5rem',
                    color: 'white',
                    fontSize: '0.875rem'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>
                  Description
                </label>
                <textarea
                  value={sessionForm.description}
                  onChange={(e) => setSessionForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional description..."
                  rows={3}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '0.5rem',
                    color: 'white',
                    fontSize: '0.875rem',
                    resize: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>
                    Source Language
                  </label>
                  <select
                    value={sessionForm.source_language}
                    onChange={(e) => setSessionForm(prev => ({ ...prev, source_language: e.target.value }))}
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
                    <option value="en" style={{ background: '#0f172a' }}>English</option>
                    <option value="es" style={{ background: '#0f172a' }}>Spanish</option>
                    <option value="fr" style={{ background: '#0f172a' }}>French</option>
                    <option value="de" style={{ background: '#0f172a' }}>German</option>
                    <option value="it" style={{ background: '#0f172a' }}>Italian</option>
                    <option value="pt" style={{ background: '#0f172a' }}>Portuguese</option>
                    <option value="zh" style={{ background: '#0f172a' }}>Chinese</option>
                    <option value="ja" style={{ background: '#0f172a' }}>Japanese</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>
                    Target Language
                  </label>
                  <select
                    value={sessionForm.target_language}
                    onChange={(e) => setSessionForm(prev => ({ ...prev, target_language: e.target.value }))}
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
                    <option value="es" style={{ background: '#0f172a' }}>Spanish</option>
                    <option value="en" style={{ background: '#0f172a' }}>English</option>
                    <option value="fr" style={{ background: '#0f172a' }}>French</option>
                    <option value="de" style={{ background: '#0f172a' }}>German</option>
                    <option value="it" style={{ background: '#0f172a' }}>Italian</option>
                    <option value="pt" style={{ background: '#0f172a' }}>Portuguese</option>
                    <option value="zh" style={{ background: '#0f172a' }}>Chinese</option>
                    <option value="ja" style={{ background: '#0f172a' }}>Japanese</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>
                  Max Participants
                </label>
                <input
                  type="number"
                  value={sessionForm.max_participants}
                  onChange={(e) => setSessionForm(prev => ({ ...prev, max_participants: parseInt(e.target.value) }))}
                  min="1"
                  max="1000"
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '0.5rem',
                    color: 'white',
                    fontSize: '0.875rem'
                  }}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{
              display: 'flex',
              gap: '1rem',
              marginTop: '2rem'
            }}>
              <button
                onClick={() => {
                  setShowNewSessionModal(false)
                  resetSessionForm()
                }}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: 'none',
                  borderRadius: '0.5rem',
                  color: 'white',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'
                }}
              >
                Cancel
              </button>
              
              <button
                onClick={handleCreateSession}
                disabled={!sessionForm.name}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  background: sessionForm.name 
                    ? 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)' 
                    : 'rgba(74, 222, 128, 0.3)',
                  border: 'none',
                  borderRadius: '0.5rem',
                  color: sessionForm.name ? 'black' : 'rgba(0, 0, 0, 0.5)',
                  fontWeight: '600',
                  cursor: sessionForm.name ? 'pointer' : 'not-allowed',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  if (sessionForm.name) {
                    e.currentTarget.style.transform = 'scale(1.05)'
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)'
                }}
              >
                Create Session
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
