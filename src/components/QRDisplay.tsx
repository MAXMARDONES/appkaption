import React, { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { QrCode, Copy, X, Users, Globe } from 'lucide-react'

interface QRDisplayProps {
  sessionId?: string
  joinCode?: string
  sessionName?: string
  participantCount?: number
  onClose?: () => void
}

export default function QRDisplay({ 
  sessionId, 
  joinCode, 
  sessionName,
  participantCount = 0,
  onClose 
}: QRDisplayProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('')
  const [copied, setCopied] = useState(false)
  
  const joinUrl = joinCode ? `${window.location.origin}/join/${joinCode}` : ''

  useEffect(() => {
    if (joinCode) {
      generateQR()
    }
  }, [joinCode])

  const generateQR = async () => {
    if (!joinCode) return
    
    try {
      const dataUrl = await QRCode.toDataURL(joinUrl, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      })
      setQrDataUrl(dataUrl)
    } catch (error) {
      console.error('Error generating QR code:', error)
    }
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(joinUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleCopyCode = () => {
    if (joinCode) {
      navigator.clipboard.writeText(joinCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  if (!joinCode) return null

  return (
    <div style={{
      position: 'fixed',
      bottom: '2rem',
      right: '2rem',
      width: '320px',
      background: 'rgba(15, 23, 42, 0.95)',
      backdropFilter: 'blur(20px)',
      borderRadius: '1rem',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)',
      padding: '1.5rem',
      zIndex: 100,
      animation: 'slideIn 0.3s ease-out'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <QrCode style={{ width: '1.25rem', height: '1.25rem', color: '#4ade80' }} />
          <h3 style={{
            fontSize: '1rem',
            fontWeight: '600',
            color: 'white'
          }}>
            Session QR Code
          </h3>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            style={{
              padding: '0.25rem',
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
            <X style={{ width: '1.25rem', height: '1.25rem' }} />
          </button>
        )}
      </div>

      {/* Session Info */}
      {sessionName && (
        <div style={{
          padding: '0.75rem',
          background: 'rgba(255, 255, 255, 0.05)',
          borderRadius: '0.5rem',
          marginBottom: '1rem'
        }}>
          <div style={{
            fontSize: '0.875rem',
            color: 'white',
            marginBottom: '0.5rem',
            fontWeight: '500'
          }}>
            {sessionName}
          </div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            fontSize: '0.75rem',
            color: 'rgba(255, 255, 255, 0.6)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Users style={{ width: '0.875rem', height: '0.875rem' }} />
              {participantCount} joined
            </div>
          </div>
        </div>
      )}

      {/* QR Code */}
      {qrDataUrl && (
        <div style={{
          background: 'white',
          borderRadius: '0.75rem',
          padding: '1rem',
          marginBottom: '1rem',
          display: 'flex',
          justifyContent: 'center'
        }}>
          <img 
            src={qrDataUrl} 
            alt="Session QR Code"
            style={{
              width: '200px',
              height: '200px',
              imageRendering: 'pixelated'
            }}
          />
        </div>
      )}

      {/* Join Code */}
      <div style={{
        padding: '0.75rem',
        background: 'rgba(74, 222, 128, 0.1)',
        border: '1px solid rgba(74, 222, 128, 0.3)',
        borderRadius: '0.5rem',
        marginBottom: '1rem'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{
              fontSize: '0.75rem',
              color: 'rgba(74, 222, 128, 0.8)',
              marginBottom: '0.25rem'
            }}>
              Join Code
            </div>
            <div style={{
              fontSize: '1.5rem',
              fontWeight: 'bold',
              color: '#4ade80',
              letterSpacing: '0.1em'
            }}>
              {joinCode}
            </div>
          </div>
          <button
            onClick={handleCopyCode}
            style={{
              padding: '0.5rem',
              background: 'rgba(74, 222, 128, 0.2)',
              border: 'none',
              borderRadius: '0.25rem',
              color: '#4ade80',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(74, 222, 128, 0.3)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(74, 222, 128, 0.2)'
            }}
          >
            <Copy style={{ width: '1rem', height: '1rem' }} />
          </button>
        </div>
      </div>

      {/* Join URL */}
      <div style={{
        padding: '0.75rem',
        background: 'rgba(255, 255, 255, 0.05)',
        borderRadius: '0.5rem',
        fontSize: '0.75rem',
        color: 'rgba(255, 255, 255, 0.6)',
        wordBreak: 'break-all',
        cursor: 'pointer',
        transition: 'all 0.2s ease'
      }}
      onClick={handleCopyLink}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'
      }}
      >
        {joinUrl}
      </div>

      {/* Copy Confirmation */}
      {copied && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          background: 'rgba(74, 222, 128, 0.95)',
          color: 'black',
          padding: '0.75rem 1.5rem',
          borderRadius: '0.5rem',
          fontWeight: '600',
          fontSize: '0.875rem',
          boxShadow: '0 10px 20px rgba(0, 0, 0, 0.3)',
          animation: 'fadeInOut 2s ease-out'
        }}>
          Copied to clipboard!
        </div>
      )}

      <style>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes fadeInOut {
          0% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(0.9);
          }
          20% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
          }
          80% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(0.9);
          }
        }
      `}</style>
    </div>
  )
}
