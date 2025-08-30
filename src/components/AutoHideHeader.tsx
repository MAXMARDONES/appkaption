import React, { useState, useEffect } from 'react'
import { Settings, Mic, Square, Languages } from 'lucide-react'
import { cn } from '../lib/utils'
import type { AppSettings } from '../App'

interface AutoHideHeaderProps {
  settings: AppSettings
  isRecording: boolean
  onStartRecording: () => void
  onStopRecording: () => void
  onOpenSettings: () => void
  onSettingsChange: (settings: AppSettings) => void
}

export default function AutoHideHeader({
  settings,
  isRecording,
  onStartRecording,
  onStopRecording,
  onOpenSettings,
  onSettingsChange
}: AutoHideHeaderProps) {
  const [isVisible, setIsVisible] = useState(false) // Start hidden
  const [isHovered, setIsHovered] = useState(false)

  // Auto-hide after 3 seconds of no activity
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isHovered && !isRecording) {
        setIsVisible(false)
      }
    }, 3000)

    return () => clearTimeout(timer)
  }, [isHovered, isRecording])

  // Show on mouse movement
  useEffect(() => {
    const handleMouseMove = () => {
      setIsVisible(true)
    }

    document.addEventListener('mousemove', handleMouseMove)
    return () => document.removeEventListener('mousemove', handleMouseMove)
  }, [])

  return (
    <>
      {/* Hover trigger area */}
      <div 
        className="absolute top-0 left-0 right-0 z-40"
        style={{ height: '5rem' }}
        onMouseEnter={() => {
          setIsVisible(true)
          setIsHovered(true)
        }}
        onMouseLeave={() => setIsHovered(false)}
      />
      
      {/* Header */}
      <header 
        className="glass-strong px-6 py-4 flex justify-between items-center gap-4 transition-all duration-500 z-50 relative"
        style={{
          borderBottom: 'none',
          flexWrap: 'wrap',
          transform: isVisible ? 'translateY(0)' : 'translateY(-100%)',
          opacity: isVisible ? 1 : 0
        }}
        onMouseEnter={() => {
          setIsVisible(true)
          setIsHovered(true)
        }}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="rounded-lg flex items-center justify-center" style={{
            width: '2rem',
            height: '2rem',
            background: 'linear-gradient(135deg, #4ade80, #16a34a)'
          }}>
            <Languages style={{ width: '1.25rem', height: '1.25rem', color: 'white' }} />
          </div>
          <div>
            <h1 className="text-xl font-bold" style={{
              background: 'linear-gradient(90deg, #4ade80, #86efac)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Kaption.live
            </h1>
            <p className="text-xs" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Live Speech Translation</p>
          </div>
        </div>
        
        {/* Language Controls */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <select 
              value={settings.fromLang}
              className="glass rounded-lg px-3 py-2 text-sm text-white border transition-colors"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                borderColor: 'rgba(255, 255, 255, 0.1)'
              }}
              onChange={(e) => {
                onSettingsChange({ ...settings, fromLang: e.target.value })
              }}
            >
              <option value="en-US">English (US)</option>
              <option value="es-ES">Español (España)</option>
              <option value="es-MX">Español (México)</option>
              <option value="pt-BR">Português (Brasil)</option>
              <option value="fr-FR">Français</option>
              <option value="de-DE">Deutsch</option>
              <option value="it-IT">Italiano</option>
              <option value="ja-JP">日本語</option>
              <option value="zh-CN">中文</option>
            </select>
            
            <div className="text-lg" style={{ color: '#4ade80' }}>→</div>
            
            <select 
              value={settings.toLang}
              className="glass rounded-lg px-3 py-2 text-sm text-white border transition-colors"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                borderColor: 'rgba(255, 255, 255, 0.1)'
              }}
              onChange={(e) => {
                onSettingsChange({ ...settings, toLang: e.target.value })
              }}
            >
              <option value="es">Español</option>
              <option value="en">English</option>
              <option value="pt">Português</option>
              <option value="fr">Français</option>
              <option value="de">Deutsch</option>
              <option value="it">Italiano</option>
              <option value="ja">日本語</option>
              <option value="zh">中文</option>
            </select>
          </div>
        </div>
        
        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={isRecording ? onStopRecording : onStartRecording}
            className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all duration-200"
            style={{
              backgroundColor: isRecording ? '#ef4444' : '#22c55e',
              color: 'white',
              animation: isRecording ? 'pulseGlow 2s infinite' : 'none'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = isRecording ? '#dc2626' : '#16a34a'
              if (!isRecording) e.currentTarget.style.transform = 'scale(1.05)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = isRecording ? '#ef4444' : '#22c55e'
              e.currentTarget.style.transform = 'scale(1)'
            }}
          >
            {isRecording ? (
              <>
                <Square style={{ width: '1rem', height: '1rem' }} />
                Stop
              </>
            ) : (
              <>
                <Mic style={{ width: '1rem', height: '1rem' }} />
                Start
              </>
            )}
          </button>
          
          <button
            onClick={onOpenSettings}
            className="p-2 rounded-lg glass transition-colors group"
            style={{ 
              backgroundColor: 'transparent',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent'
            }}
            title="Settings (Ctrl+,)"
          >
            <Settings 
              className="transition-all group-hover:rotate-90" 
              style={{ 
                width: '1.25rem', 
                height: '1.25rem', 
                color: 'rgba(255, 255, 255, 0.8)' 
              }} 
            />
          </button>
        </div>
      </header>
    </>
  )
}
