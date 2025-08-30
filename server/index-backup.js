import express from 'express'
import cors from 'cors'
import { createServer } from 'http'
import { Server } from 'socket.io'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import stripeRoutes from './routes/stripe.js'
import * as sdk from 'microsoft-cognitiveservices-speech-sdk'

// Load environment variables
dotenv.config()

console.log('🚀 [SERVER] Starting Kaption.live backend...')
console.log('🔑 [SERVER] Azure Speech Key:', process.env.AZURE_SPEECH_KEY ? '***PROVIDED***' : '❌ MISSING')
console.log('🌍 [SERVER] Azure Speech Region:', process.env.AZURE_SPEECH_REGION)

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? 'https://kaption.live' 
      : 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
})

// Middleware
app.use(cors())
app.use('/api/stripe/webhook', express.raw({type: 'application/json'})) // Raw body for Stripe webhooks
app.use(express.json())

// Routes
app.use('/api/stripe', stripeRoutes)

// Store active translation instances and master sessions
const translationInstances = new Map()
const sessionParticipants = new Map()
const masterSessions = new Map() // sessionId -> { socketId, recognizer, translator }

// Azure Speech Translation Manager
class AzureSpeechManager {
  constructor(sessionId, sourceLanguage, targetLanguages, masterSocketId) {
    this.sessionId = sessionId
    this.sourceLanguage = sourceLanguage
    this.targetLanguages = targetLanguages
    this.masterSocketId = masterSocketId
    this.recognizer = null
    this.translator = null
    this.isActive = false
    
    console.log('🎤 [AZURE] Creating speech manager:', {
      sessionId,
      sourceLanguage,
      targetLanguages,
      masterSocketId
    })
    
    this.initializeAzure()
  }

  initializeAzure() {
    try {
      console.log('🔧 [AZURE] Initializing Azure Speech SDK...')
      
      // Create speech config
      const speechConfig = sdk.SpeechConfig.fromSubscription(
        process.env.AZURE_SPEECH_KEY,
        process.env.AZURE_SPEECH_REGION
      )
      speechConfig.speechRecognitionLanguage = this.sourceLanguage
      
      // Create translation config
      const translationConfig = sdk.SpeechTranslationConfig.fromSubscription(
        process.env.AZURE_SPEECH_KEY,
        process.env.AZURE_SPEECH_REGION
      )
      translationConfig.speechRecognitionLanguage = this.sourceLanguage
      
      // Add target languages
      this.targetLanguages.forEach(lang => {
        translationConfig.addTargetLanguage(lang)
        console.log('🌐 [AZURE] Added target language:', lang)
      })
      
      console.log('✅ [AZURE] Azure Speech SDK initialized')
      
    } catch (error) {
      console.error('❌ [AZURE] Error initializing Azure:', error)
    }
  }

  startListening(audioStream) {
    console.log('🎧 [AZURE] Starting speech recognition...')
    
    try {
      // Create audio config from stream
      const audioConfig = sdk.AudioConfig.fromStreamInput(audioStream)
      
      // Create translation recognizer
      const translationConfig = sdk.SpeechTranslationConfig.fromSubscription(
        process.env.AZURE_SPEECH_KEY,
        process.env.AZURE_SPEECH_REGION
      )
      translationConfig.speechRecognitionLanguage = this.sourceLanguage
      
      this.targetLanguages.forEach(lang => {
        translationConfig.addTargetLanguage(lang)
      })
      
      this.translator = new sdk.TranslationRecognizer(translationConfig, audioConfig)
      
      // Handle recognition results
      this.translator.recognizing = (s, e) => {
        console.log('🔄 [AZURE] Recognizing:', e.result.text)
        
        // Send intermediate results
        const translations = {}
        this.targetLanguages.forEach(lang => {
          translations[lang] = e.result.translations.get(lang) || ''
        })
        
        this.broadcastTranslation(e.result.text, translations, false)
      }
      
      this.translator.recognized = (s, e) => {
        if (e.result.reason === sdk.ResultReason.TranslatedSpeech) {
          console.log('✅ [AZURE] Final recognition:', e.result.text)
          
          const translations = {}
          this.targetLanguages.forEach(lang => {
            translations[lang] = e.result.translations.get(lang) || ''
          })
          
          this.broadcastTranslation(e.result.text, translations, true)
        }
      }
      
      this.translator.canceled = (s, e) => {
        console.error('❌ [AZURE] Recognition canceled:', e.errorDetails)
        this.isActive = false
      }
      
      this.translator.sessionStopped = (s, e) => {
        console.log('⏹️ [AZURE] Session stopped')
        this.isActive = false
      }
      
      // Start continuous recognition
      this.translator.startContinuousRecognitionAsync(
        () => {
          console.log('✅ [AZURE] Continuous recognition started')
          this.isActive = true
        },
        (error) => {
          console.error('❌ [AZURE] Error starting recognition:', error)
        }
      )
      
    } catch (error) {
      console.error('❌ [AZURE] Error in startListening:', error)
    }
  }

  broadcastTranslation(originalText, translations, isFinal) {
    console.log(`📡 [AZURE] Broadcasting ${isFinal ? 'final' : 'interim'} translation:`, {
      original: originalText,
      translations,
      sessionId: this.sessionId
    })
    
    // Send to all participants in this session
    Object.keys(translations).forEach(targetLang => {
      const instanceKey = `${this.sessionId}-${this.sourceLanguage}-${targetLang}`
      
      io.to(instanceKey).emit('translation-update', {
        originalText,
        translatedText: translations[targetLang],
        targetLanguage: targetLang,
        isFinal,
        timestamp: Date.now()
      })
    })
  }

  stopListening() {
    console.log('⏹️ [AZURE] Stopping speech recognition...')
    
    if (this.translator) {
      this.translator.stopContinuousRecognitionAsync(
        () => {
          console.log('✅ [AZURE] Recognition stopped')
          this.translator.close()
          this.translator = null
        },
        (error) => {
          console.error('❌ [AZURE] Error stopping recognition:', error)
        }
      )
    }
    
    this.isActive = false
  }

  // Temporary mock method for testing
  startMockRecognition() {
    console.log('🎭 [AZURE] Starting MOCK recognition for testing...')
    this.isActive = true
    
    const mockPhrases = [
      "Welcome everyone to today's presentation",
      "We're excited to share our latest innovations with you",
      "Let's begin with an overview of our progress this quarter",
      "Thank you all for joining us today"
    ]
    
    let phraseIndex = 0
    const interval = setInterval(() => {
      if (phraseIndex < mockPhrases.length && this.isActive) {
        const originalText = mockPhrases[phraseIndex]
        
        // Mock translations for each target language
        const translations = {}
        this.targetLanguages.forEach(lang => {
          translations[lang] = this.getMockTranslation(originalText, lang)
        })
        
        console.log('🎭 [AZURE] Mock translation:', { originalText, translations })
        this.broadcastTranslation(originalText, translations, true)
        
        phraseIndex++
      } else {
        clearInterval(interval)
        console.log('🎭 [AZURE] Mock recognition completed')
      }
    }, 4000)
  }
  
  getMockTranslation(text, targetLang) {
    const translations = {
      "Welcome everyone to today's presentation": {
        es: "Bienvenidos todos a la presentación de hoy",
        fr: "Bienvenue à tous à la présentation d'aujourd'hui",
        pt: "Bem-vindos todos à apresentação de hoje"
      },
      "We're excited to share our latest innovations with you": {
        es: "Estamos emocionados de compartir nuestras últimas innovaciones con ustedes",
        fr: "Nous sommes ravis de partager nos dernières innovations avec vous",
        pt: "Estamos empolgados em compartilhar nossas últimas inovações com vocês"
      },
      "Let's begin with an overview of our progress this quarter": {
        es: "Comencemos con una descripción general de nuestro progreso este trimestre",
        fr: "Commençons par un aperçu de nos progrès ce trimestre",
        pt: "Vamos começar com uma visão geral do nosso progresso neste trimestre"
      },
      "Thank you all for joining us today": {
        es: "Gracias a todos por acompañarnos hoy",
        fr: "Merci à tous de nous avoir rejoints aujourd'hui",
        pt: "Obrigado a todos por se juntarem a nós hoje"
      }
    }
    
    return translations[text]?.[targetLang] || text
  }

  destroy() {
    this.stopListening()
    console.log('🗑️ [AZURE] Speech manager destroyed for session:', this.sessionId)
  }
}

// Translation instance management
class TranslationInstance {
  constructor(sessionId, sourceLanguage, targetLanguage) {
    this.id = `${sessionId}-${sourceLanguage}-${targetLanguage}`
    this.sessionId = sessionId
    this.sourceLanguage = sourceLanguage
    this.targetLanguage = targetLanguage
    this.participants = new Set()
    this.isActive = false
    this.lastActivity = Date.now()
  }

  addParticipant(socketId) {
    this.participants.add(socketId)
    this.lastActivity = Date.now()
    console.log(`👤 [INSTANCE] Added participant to ${this.id}, total: ${this.participants.size}`)
  }

  removeParticipant(socketId) {
    this.participants.delete(socketId)
    this.lastActivity = Date.now()
    console.log(`👋 [INSTANCE] Removed participant from ${this.id}, remaining: ${this.participants.size}`)
    return this.participants.size === 0
  }

  shouldTerminate() {
    // Terminate if no participants for 5 minutes
    return this.participants.size === 0 && 
           (Date.now() - this.lastActivity) > 5 * 60 * 1000
  }
}

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('🔌 [SOCKET] New client connected:', socket.id)

  // Master session joins (for presenters)
  socket.on('join-master-session', async (data) => {
    const { sessionId, sourceLanguage, targetLanguages } = data
    
    console.log('🎤 [SOCKET] Master joining session:', {
      sessionId,
      sourceLanguage,
      targetLanguages,
      socketId: socket.id
    })
    
    // Create Azure Speech Manager for this master session
    const speechManager = new AzureSpeechManager(sessionId, sourceLanguage, targetLanguages, socket.id)
    
    // Store master session
    masterSessions.set(sessionId, {
      socketId: socket.id,
      speechManager,
      sourceLanguage,
      targetLanguages
    })
    
    // Join master room
    socket.join(`master-${sessionId}`)
    
    socket.emit('master-session-ready', {
      sessionId,
      isReady: true
    })
    
    console.log('✅ [SOCKET] Master session ready:', sessionId)
  })

  // Mobile session joins (for attendees)
  socket.on('join-mobile-session', async (data) => {
    const { sessionId, targetLanguage, sourceLanguage = 'en', deviceId, qrId } = data
    
    console.log('📱 [SOCKET] Mobile joining session:', {
      sessionId,
      targetLanguage,
      sourceLanguage,
      deviceId,
      qrId,
      socketId: socket.id
    })
    
    // Create or get translation instance for this language pair
    const instanceKey = `${sessionId}-${sourceLanguage}-${targetLanguage}`
    let instance = translationInstances.get(instanceKey)
    
    if (!instance) {
      instance = new TranslationInstance(sessionId, sourceLanguage, targetLanguage)
      translationInstances.set(instanceKey, instance)
      console.log('🆕 [SOCKET] Created new translation instance:', instanceKey)
    }
    
    // Add participant to instance
    instance.addParticipant(socket.id)
    
    // Store participant info
    sessionParticipants.set(socket.id, {
      sessionId,
      deviceId,
      targetLanguage,
      sourceLanguage,
      instanceId: instance.id,
      qrId,
      isMobile: true
    })
    
    // Join socket rooms
    socket.join(instanceKey)
    socket.join(`session-${sessionId}`)
    socket.join(`mobile-${sessionId}`)
    
    // Send current instance info
    socket.emit('mobile-session-ready', {
      instanceId: instance.id,
      participantCount: instance.participants.size,
      isActive: instance.isActive,
      targetLanguage
    })
    
    // Notify others in the session
    socket.to(`session-${sessionId}`).emit('participant-joined', {
      participantCount: getSessionParticipantCount(sessionId),
      targetLanguage,
      isMobile: true
    })
    
    console.log(`📱 [SOCKET] Mobile client joined session ${sessionId} with language ${targetLanguage}`)
  })

  // Handle audio stream from master session
  socket.on('audio-stream', (audioData) => {
    const masterSession = Array.from(masterSessions.values()).find(ms => ms.socketId === socket.id)
    
    if (masterSession && masterSession.speechManager) {
      console.log('🎵 [SOCKET] Received audio stream from master, length:', audioData.length)
      
      // Process audio through Azure Speech SDK
      // Note: This is a simplified version - in production you'd handle streaming audio differently
      masterSession.speechManager.processAudioChunk(audioData)
    }
  })

  // Start/stop recording from master
  socket.on('start-recording', (data) => {
    const { sessionId } = data
    const masterSession = masterSessions.get(sessionId)
    
    if (masterSession && masterSession.socketId === socket.id) {
      console.log('▶️ [SOCKET] Starting recording for session:', sessionId)
      
      // For now, we'll simulate the speech recognition
      // In production, this would connect to the actual microphone stream
      masterSession.speechManager.startMockRecognition()
      
      socket.emit('recording-started', { sessionId })
      socket.to(`session-${sessionId}`).emit('session-started', { sessionId })
    }
  })

  socket.on('stop-recording', (data) => {
    const { sessionId } = data
    const masterSession = masterSessions.get(sessionId)
    
    if (masterSession && masterSession.socketId === socket.id) {
      console.log('⏹️ [SOCKET] Stopping recording for session:', sessionId)
      
      masterSession.speechManager.stopListening()
      
      socket.emit('recording-stopped', { sessionId })
      socket.to(`session-${sessionId}`).emit('session-stopped', { sessionId })
    }
  })

  // Handle translation text
  socket.on('translation-text', (data) => {
    const participant = sessionParticipants.get(socket.id)
    if (!participant) return
    
    const { originalText, translatedText, timestamp } = data
    
    // Broadcast to all participants in the same instance
    io.to(participant.instanceId).emit('translation-update', {
      originalText,
      translatedText,
      timestamp,
      instanceId: participant.instanceId
    })
  })

  // Handle session control
  socket.on('session-control', (data) => {
    const { sessionId, action } = data
    
    // Broadcast control action to all participants
    io.to(`session-${sessionId}`).emit('session-control-update', {
      action,
      timestamp: Date.now()
    })
    
    if (action === 'stop') {
      // Mark all instances as inactive
      translationInstances.forEach((instance) => {
        if (instance.sessionId === sessionId) {
          instance.isActive = false
        }
      })
    }
  })

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('🔌 [SOCKET] Client disconnected:', socket.id)
    
    // Check if this was a master session
    const masterSession = Array.from(masterSessions.entries()).find(([sessionId, session]) => session.socketId === socket.id)
    
    if (masterSession) {
      const [sessionId, session] = masterSession
      console.log('🎤 [SOCKET] Master session disconnected:', sessionId)
      
      // Stop speech recognition and cleanup
      session.speechManager.destroy()
      masterSessions.delete(sessionId)
      
      // Notify all participants that master disconnected
      socket.to(`session-${sessionId}`).emit('master-disconnected', { sessionId })
    }
    
    // Handle mobile participant disconnection
    const participant = sessionParticipants.get(socket.id)
    
    if (participant) {
      console.log('📱 [SOCKET] Mobile participant disconnected:', participant)
      
      const instance = translationInstances.get(participant.instanceId)
      
      if (instance) {
        const isEmpty = instance.removeParticipant(socket.id)
        
        // If instance is empty, schedule for removal
        if (isEmpty) {
          setTimeout(() => {
            if (instance.shouldTerminate()) {
              translationInstances.delete(participant.instanceId)
              console.log(`🗑️ [SOCKET] Translation instance ${participant.instanceId} terminated`)
            }
          }, 5 * 60 * 1000) // 5 minutes
        }
        
        // Notify others
        socket.to(`session-${participant.sessionId}`).emit('participant-left', {
          participantCount: getSessionParticipantCount(participant.sessionId),
          targetLanguage: participant.targetLanguage
        })
      }
      
      sessionParticipants.delete(socket.id)
    }
  })
})

// Helper functions
function getSessionParticipantCount(sessionId) {
  let count = 0
  sessionParticipants.forEach((participant) => {
    if (participant.sessionId === sessionId) {
      count++
    }
  })
  return count
}

// REST API endpoints
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    activeInstances: translationInstances.size,
    activeParticipants: sessionParticipants.size
  })
})

app.get('/api/sessions/:sessionId/stats', (req, res) => {
  const { sessionId } = req.params
  
  const instances = []
  translationInstances.forEach((instance) => {
    if (instance.sessionId === sessionId) {
      instances.push({
        id: instance.id,
        sourceLanguage: instance.sourceLanguage,
        targetLanguage: instance.targetLanguage,
        participantCount: instance.participants.size,
        isActive: instance.isActive
      })
    }
  })
  
  res.json({
    sessionId,
    participantCount: getSessionParticipantCount(sessionId),
    instances
  })
})

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(join(__dirname, '../dist')))
  
  app.get('*', (req, res) => {
    res.sendFile(join(__dirname, '../dist/index.html'))
  })
}

// Start server
const PORT = process.env.SERVER_PORT || 3001
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
  console.log(`WebSocket server ready for connections`)
})
