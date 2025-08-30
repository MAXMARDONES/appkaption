import React, { useState, useEffect, useCallback, useRef } from 'react'
import * as sdk from 'microsoft-cognitiveservices-speech-sdk'
import { 
  Settings, 
  Mic, 
  Square, 
  Languages,
  Palette,
  Type,
  Image as ImageIcon,
  User,
  Eye,
  EyeOff,
  Upload,
  X
} from 'lucide-react'

import { cn, colorSchemes, gradientTemplates, fontFamilies, visualizationStyles } from './lib/utils'
import SettingsPanel from './components/SettingsPanel'
import SpeakerFooter from './components/SpeakerFooter'
import TextDisplay from './components/TextDisplay'
import AutoHideHeader from './components/AutoHideHeader'

export interface AppSettings {
  // Display
  showOriginal: boolean
  showTranslated: boolean
  visualizationStyle: keyof typeof visualizationStyles
  
  // Typography
  originalFontSize: number
  translatedFontSize: number
  fontFamily: string
  
  // Theme & Colors
  colorScheme: keyof typeof colorSchemes
  darkMode: boolean
  
  // Background
  backgroundType: 'solid' | 'gradient' | 'image'
  backgroundGradient: string
  backgroundImage: string | null
  
  // Text Behavior
  textHistory: boolean // true = history, false = disappearing
  textPosition: 'top' | 'center' | 'bottom'
  
  // Branding
  customLogo: string | null
  
  // Speaker Info
  speakerPhoto: string | null
  speakerName: string
  speakerBio: string
  showSpeakerInfo: boolean
  
  // Languages
  fromLang: string
  toLang: string
}

const defaultSettings: AppSettings = {
  showOriginal: true,
  showTranslated: true,
  visualizationStyle: 'overlay',
  originalFontSize: 32,
  translatedFontSize: 40,
  fontFamily: 'Inter',
  colorScheme: 'kaption',
  darkMode: true,
  backgroundType: 'solid',
  backgroundGradient: gradientTemplates[3].gradient, // Emerald Dream
  backgroundImage: null,
  textHistory: false,
  textPosition: 'center',
  customLogo: null,
  speakerPhoto: null,
  speakerName: '',
  speakerBio: '',
  showSpeakerInfo: false,
  fromLang: 'en-US',
  toLang: 'es'
}

interface TextEntry {
  id: string
  original: string
  translated: string
  timestamp: number
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings)
  const [isRecording, setIsRecording] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [status, setStatus] = useState('Ready to start')
  const [currentText, setCurrentText] = useState({ original: '', translated: '' })
  const [textHistory, setTextHistory] = useState<TextEntry[]>([])
  
  const recognizerRef = useRef<sdk.TranslationRecognizer | null>(null)
  const textIdCounter = useRef(0)

  // Load settings from localStorage
  useEffect(() => {
    // Force dark theme immediately
    document.documentElement.setAttribute('data-theme', 'dark')
    document.body.style.background = '#0a0f1c'
    document.body.style.color = '#ffffff'
    
    const saved = localStorage.getItem('kaptionSettings')
    if (saved) {
      try {
        const parsedSettings = { ...defaultSettings, ...JSON.parse(saved) }
        setSettings(parsedSettings)
        applySettings(parsedSettings)
      } catch (e) {
        console.warn('Error loading settings, using defaults')
        applySettings(defaultSettings)
      }
    } else {
      applySettings(defaultSettings)
    }
  }, [])

  // Save settings to localStorage
  const saveSettings = useCallback((newSettings: AppSettings) => {
    localStorage.setItem('kaptionSettings', JSON.stringify(newSettings))
    setSettings(newSettings)
    applySettings(newSettings)
  }, [])

  // Apply settings to CSS variables and body classes
  const applySettings = useCallback((settings: AppSettings) => {
    const root = document.documentElement
    const body = document.body
    
    // Force dark theme always
    root.setAttribute('data-theme', 'dark')
    
    // Color scheme
    const scheme = colorSchemes[settings.colorScheme]
    root.style.setProperty('--primary-color', scheme.primary)
    root.style.setProperty('--primary-hover', scheme.secondary)
    root.style.setProperty('--accent-color', scheme.accent)
    root.style.setProperty('--primary-dark', scheme.dark)
    root.style.setProperty('--primary-rgb', scheme.rgb)
    
    // Font sizes
    root.style.setProperty('--original-font-size', `${settings.originalFontSize}px`)
    root.style.setProperty('--translated-font-size', `${settings.translatedFontSize}px`)
    
    // Font family
    root.style.setProperty('--current-font', `'${settings.fontFamily}', -apple-system, BlinkMacSystemFont, system-ui, sans-serif`)
    
    // Text position
    root.style.setProperty('--text-position', 
      settings.textPosition === 'top' ? 'flex-start' : 
      settings.textPosition === 'bottom' ? 'flex-end' : 'center'
    )
    
    // Clear any existing background classes
    body.className = body.className.replace(/has-(bg-image|gradient)/g, '')
    
    // Set background to dark theme
    body.style.background = 'var(--bg-primary)'
    body.style.backgroundImage = 'none'
    
    if (settings.backgroundType === 'image' && settings.backgroundImage) {
      body.style.backgroundImage = `url(${settings.backgroundImage})`
      body.style.backgroundSize = 'cover'
      body.style.backgroundPosition = 'center'
      body.classList.add('has-bg-image')
    } else if (settings.backgroundType === 'gradient') {
      body.style.background = settings.backgroundGradient
      body.classList.add('has-gradient')
    }
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault()
        setIsSettingsOpen(true)
      }
      
      if (e.key === 'Escape') {
        setIsSettingsOpen(false)
      }
      
      if (e.key === ' ' && !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) {
        e.preventDefault()
        if (isRecording) {
          stopTranslation()
        } else {
          startTranslation()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isRecording])

  const addToHistory = useCallback((original: string, translated: string) => {
    if (!settings.textHistory) return
    
    const newEntry: TextEntry = {
      id: (textIdCounter.current++).toString(),
      original,
      translated,
      timestamp: Date.now()
    }
    
    setTextHistory(prev => [...prev, newEntry].slice(-20)) // Keep last 20 entries
  }, [settings.textHistory])

  const startTranslation = async () => {
    try {
      const speechKey = import.meta.env.VITE_SPEECH_KEY
      const speechRegion = import.meta.env.VITE_SPEECH_REGION
      
      if (!speechKey || !speechRegion) {
        setStatus('Error: Configure VITE_SPEECH_KEY and VITE_SPEECH_REGION in .env')
        return
      }

      await navigator.mediaDevices.getUserMedia({ audio: true })
      
      const speechConfig = sdk.SpeechTranslationConfig.fromSubscription(speechKey, speechRegion)
      speechConfig.speechRecognitionLanguage = settings.fromLang
      speechConfig.addTargetLanguage(settings.toLang)
      
      const audioConfig = sdk.AudioConfig.fromDefaultMicrophoneInput()
      recognizerRef.current = new sdk.TranslationRecognizer(speechConfig, audioConfig)
      
      recognizerRef.current.recognizing = (_sender, e) => {
        if (e.result.text) {
          const translation = e.result.translations.get(settings.toLang)
          setCurrentText({
            original: e.result.text,
            translated: translation || ''
          })
        }
      }
      
      recognizerRef.current.recognized = (_sender, e) => {
        if (e.result.reason === sdk.ResultReason.TranslatedSpeech) {
          const translation = e.result.translations.get(settings.toLang)
          const finalText = {
            original: e.result.text,
            translated: translation || ''
          }
          
          setCurrentText(finalText)
          addToHistory(finalText.original, finalText.translated)
          
          // Clear current text if not keeping history
          if (!settings.textHistory) {
            setTimeout(() => {
              setCurrentText({ original: '', translated: '' })
            }, 5000) // Clear after 5 seconds
          }
        }
      }
      
      recognizerRef.current.canceled = (_sender, e) => {
        console.error('Recognition canceled:', e.reason)
        if (e.reason === sdk.CancellationReason.Error) {
          setStatus(`Error: ${e.errorDetails}`)
        }
        setIsRecording(false)
      }
      
      recognizerRef.current.sessionStopped = () => {
        setIsRecording(false)
      }
      
      recognizerRef.current.startContinuousRecognitionAsync(
        () => {
          setIsRecording(true)
          setStatus('Listening...')
        },
        (err) => {
          console.error('Error starting recognition:', err)
          setStatus('Error starting recognition')
          setIsRecording(false)
        }
      )
      
    } catch (error) {
      console.error('Error:', error)
      setStatus('Error accessing microphone')
      setIsRecording(false)
    }
  }

  const stopTranslation = () => {
    if (recognizerRef.current) {
      recognizerRef.current.stopContinuousRecognitionAsync(
        () => {
          recognizerRef.current?.close()
          recognizerRef.current = null
          setIsRecording(false)
          setStatus('Ready to start')
          if (!settings.textHistory) {
            setCurrentText({ original: '', translated: '' })
          }
        },
        (err) => {
          console.error('Error stopping:', err)
          setIsRecording(false)
        }
      )
    }
  }

  return (
    <div 
      className="min-h-screen relative overflow-hidden" 
      style={{ 
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)'
      }}
    >
      
      {/* Custom Logo */}
      {settings.customLogo && (
        <img
          src={settings.customLogo}
          alt="Custom Logo"
          className="absolute top-8 left-8 z-10 max-w-48 max-h-20 object-contain opacity-90 hover:opacity-100 transition-opacity"
        />
      )}
      
      {/* Content */}
      <div className="relative h-screen flex flex-col" style={{ zIndex: 2 }}>
        {/* Auto-hide Header */}
        <AutoHideHeader
          settings={settings}
          isRecording={isRecording}
          onStartRecording={startTranslation}
          onStopRecording={stopTranslation}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onSettingsChange={saveSettings}
        />
        
        {/* Main Content */}
        <main className="flex-1 relative">
          <TextDisplay
            settings={settings}
            currentText={currentText}
            textHistory={textHistory}
            isRecording={isRecording}
          />
        </main>
        
        {/* Speaker Footer */}
        {settings.showSpeakerInfo && (
          <SpeakerFooter settings={settings} />
        )}
        
        {/* Status Bar */}
        <div className="glass-strong px-6 py-4 flex items-center justify-center gap-3" style={{
          borderTop: 'none'
        }}>
          <div 
            className={`rounded-full transition-all duration-300 ${isRecording ? 'animate-pulse' : ''}`}
            style={{
              width: '0.75rem',
              height: '0.75rem',
              backgroundColor: isRecording ? 'var(--danger-color)' : '#6b7280'
            }}
          />
          <span className="text-sm" style={{ color: 'rgba(255, 255, 255, 0.8)' }}>{status}</span>
        </div>
      </div>
      
      {/* Settings Panel */}
      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSettingsChange={saveSettings}
      />
      
      {/* Keyboard Shortcut Hint */}
      <div className="fixed bottom-4 right-4 glass rounded-lg px-3 py-2 text-xs text-white/60 z-50">
        Press Ctrl+, for settings
      </div>
    </div>
  )
}
