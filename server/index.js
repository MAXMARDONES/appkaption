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

console.log('🚀 [SERVER] Starting Kaption.live backend with OPTIMIZED ARCHITECTURE...')
console.log('🔑 [SERVER] Azure Speech Key:', process.env.AZURE_SPEECH_KEY ? '***PROVIDED***' : '❌ MISSING')
console.log('🌍 [SERVER] Azure Speech Region:', process.env.AZURE_SPEECH_REGION)

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? ['https://app.kaption.live', 'https://kaption.live'] 
      : 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
})

// Middleware
app.use(cors())
app.use('/api/stripe/webhook', express.raw({type: 'application/json'}))
app.use(express.json())

// Routes
app.use('/api/stripe', stripeRoutes)

// NUEVA ARQUITECTURA: 1 instancia Azure = 1 par de idiomas (source → target)
const azureInstances = new Map() // instanceKey (sessionId-source-target) → AzureInstance
const masterSessions = new Map() // sessionId → MasterSession
const mobileParticipants = new Map() // socketId → MobileParticipant

// Azure Speech Instance - UNA instancia por par de idiomas
class AzureInstance {
  constructor(sessionId, sourceLanguage, targetLanguage) {
    this.instanceKey = `${sessionId}-${sourceLanguage}-${targetLanguage}`
    this.sessionId = sessionId
    this.sourceLanguage = sourceLanguage
    this.targetLanguage = targetLanguage
    this.participants = new Set() // socketIds conectados a esta instancia
    this.translator = null
    this.pushStream = null
    this.isActive = false
    this.lastActivity = Date.now()
    
    console.log('🎯 [AZURE] Creating SINGLE translation instance:', {
      instanceKey: this.instanceKey,
      sourceLanguage,
      targetLanguage,
      optimizedForCosts: true
    })
  }

  addParticipant(socketId) {
    this.participants.add(socketId)
    this.lastActivity = Date.now()
    console.log(`👤 [AZURE] Added participant to ${this.instanceKey}, total: ${this.participants.size}`)
  }

  removeParticipant(socketId) {
    this.participants.delete(socketId)
    this.lastActivity = Date.now()
    const isEmpty = this.participants.size === 0
    console.log(`👋 [AZURE] Removed participant from ${this.instanceKey}, remaining: ${this.participants.size}`)
    return isEmpty
  }

  startTranslation() {
    console.log(`🎧 [AZURE] Starting translation for ${this.instanceKey} (push stream)...`)

    try {
      const translationConfig = sdk.SpeechTranslationConfig.fromSubscription(
        process.env.AZURE_SPEECH_KEY,
        process.env.AZURE_SPEECH_REGION
      )
      // Convert short language codes to full Azure locale codes
      const azureLanguageMap = {
        'en': 'en-US',
        'es': 'es-ES', 
        'fr': 'fr-FR',
        'de': 'de-DE',
        'it': 'it-IT',
        'pt': 'pt-BR',
        'zh': 'zh-CN',
        'ja': 'ja-JP',
        'ko': 'ko-KR',
        'ar': 'ar-SA',
        'ru': 'ru-RU',
        'hi': 'hi-IN'
      }
      
      const azureSourceLang = azureLanguageMap[this.sourceLanguage] || this.sourceLanguage
      const azureTargetLang = azureLanguageMap[this.targetLanguage] || this.targetLanguage
      
      console.log(`🌐 [AZURE] Language mapping for ${this.instanceKey}:`, {
        sourceLanguage: this.sourceLanguage,
        targetLanguage: this.targetLanguage,
        azureSourceLang,
        azureTargetLang
      })
      
      translationConfig.speechRecognitionLanguage = azureSourceLang
      translationConfig.addTargetLanguage(azureTargetLang)

      // Create push stream expecting 16kHz, 16-bit, mono PCM
      console.log(`🔧 [AZURE] Creating push stream for ${this.instanceKey}...`)
      const audioFormat = sdk.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1)
      this.pushStream = sdk.AudioInputStream.createPushStream(audioFormat)
      const audioConfig = sdk.AudioConfig.fromStreamInput(this.pushStream)

      console.log(`🔧 [AZURE] Creating TranslationRecognizer for ${this.instanceKey}...`)
      this.translator = new sdk.TranslationRecognizer(translationConfig, audioConfig)
      
      console.log(`✅ [AZURE] TranslationRecognizer created for ${this.instanceKey}`)

      this.translator.recognizing = (s, e) => {
        const translatedText = e.result.translations.get(azureTargetLang) || ''
        if (e.result.text || translatedText) {
          console.log(`🔄 [AZURE] ${this.instanceKey} recognizing:`, e.result.text, '→', translatedText)
          this.broadcastToParticipants(e.result.text, translatedText, false)
        }
      }

      this.translator.recognized = (s, e) => {
        if (e.result.reason === sdk.ResultReason.TranslatedSpeech) {
          const translatedText = e.result.translations.get(azureTargetLang) || ''
          console.log(`✅ [AZURE] ${this.instanceKey} final:`, e.result.text, '→', translatedText)
          this.broadcastToParticipants(e.result.text, translatedText, true)
        }
      }

      this.translator.canceled = (s, e) => {
        console.error(`❌ [AZURE] ${this.instanceKey} canceled:`, e.errorDetails)
        this.isActive = false
      }

      this.translator.sessionStarted = () => {
        console.log(`🟢 [AZURE] ${this.instanceKey} session started`)
      }

      this.translator.sessionStopped = () => {
        console.log(`⏹️ [AZURE] ${this.instanceKey} session stopped`)
        this.isActive = false
      }

      this.translator.startContinuousRecognitionAsync(
        () => {
          console.log(`✅ [AZURE] ${this.instanceKey} translation started (push)`)
          this.isActive = true
        },
        (error) => {
          console.error(`❌ [AZURE] ${this.instanceKey} error starting:`, {
            error: error.toString(),
            details: error.details || 'No details',
            code: error.code || 'No code'
          })
        }
      )
    } catch (error) {
      console.error(`❌ [AZURE] Error starting ${this.instanceKey}:`, error)
    }
  }

  receiveAudioChunk(chunk) {
    this.chunkCount = (this.chunkCount || 0) + 1
    this.lastLogTime = this.lastLogTime || 0
    
    // Log every 5 seconds
    if (Date.now() - this.lastLogTime > 5000) {
      console.log(`🎵 [AZURE] Audio streaming status for ${this.instanceKey}:`, {
        chunksReceived: this.chunkCount,
        currentChunkSize: chunk ? chunk.length : 0,
        hasTranslator: !!this.translator,
        hasPushStream: !!this.pushStream,
        isActive: this.isActive,
        participantCount: this.participants.size,
        lastActivity: new Date(this.lastActivity).toLocaleTimeString()
      })
      this.lastLogTime = Date.now()
    }
    
    try {
      // Lazy start on first chunk
      if (!this.translator || !this.pushStream) {
        console.log(`🚀 [AZURE] Lazy starting translation for ${this.instanceKey}...`)
        this.startTranslation()
        
        // Wait a bit for Azure to initialize
        setTimeout(() => {
          if (this.pushStream && chunk && chunk.length > 0) {
            console.log(`📡 [AZURE] Writing delayed chunk to ${this.instanceKey}, size:`, chunk.length)
            this.pushStream.write(chunk)
          }
        }, 100)
      } else if (this.pushStream && chunk && chunk.length > 0) {
        // Only log occasionally to avoid spam
        if (this.chunkCount % 100 === 0) {
          console.log(`📡 [AZURE] Writing chunk ${this.chunkCount} to ${this.instanceKey}, size:`, chunk.length)
        }
        this.pushStream.write(chunk)
        this.lastActivity = Date.now()
      } else {
        console.log(`⚠️ [AZURE] Skipping chunk for ${this.instanceKey} - invalid data`)
      }
    } catch (err) {
      console.error(`❌ [AZURE] Error pushing audio to ${this.instanceKey}:`, {
        error: err.message,
        stack: err.stack,
        chunkSize: chunk ? chunk.length : 0
      })
    }
  }

  // Temporary mock method for testing
  startMockTranslation() {
    console.log(`🎭 [AZURE] Starting MOCK translation for ${this.instanceKey}...`)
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
        const translatedText = this.getMockTranslation(originalText, this.targetLanguage)
        
        console.log(`🎭 [AZURE] ${this.instanceKey} mock:`, originalText, '→', translatedText)
        this.broadcastToParticipants(originalText, translatedText, true)
        
        phraseIndex++
      } else {
        clearInterval(interval)
        console.log(`🎭 [AZURE] ${this.instanceKey} mock completed`)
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

  broadcastToParticipants(originalText, translatedText, isFinal) {
    console.log(`📡 [AZURE] Broadcasting from ${this.instanceKey} to ${this.participants.size} participants`)
    
    // Send to all participants in this specific instance
    this.participants.forEach(socketId => {
      io.to(socketId).emit('translation-update', {
        originalText,
        translatedText,
        targetLanguage: this.targetLanguage,
        sourceLanguage: this.sourceLanguage,
        isFinal,
        instanceKey: this.instanceKey,
        timestamp: Date.now()
      })
    })
  }

  stopTranslation() {
    console.log(`⏹️ [AZURE] Stopping translation for ${this.instanceKey}...`)
    
    if (this.translator) {
      this.translator.stopContinuousRecognitionAsync(
        () => {
          console.log(`✅ [AZURE] ${this.instanceKey} stopped`)
          this.translator.close()
          this.translator = null
        },
        (error) => {
          console.error(`❌ [AZURE] Error stopping ${this.instanceKey}:`, error)
        }
      )
    }
    if (this.pushStream) {
      try { this.pushStream.close(); } catch {}
      this.pushStream = null
    }
    
    this.isActive = false
  }

  shouldTerminate() {
    // Terminate if no participants for 5 minutes
    return this.participants.size === 0 && 
           (Date.now() - this.lastActivity) > 5 * 60 * 1000
  }

  destroy() {
    this.stopTranslation()
    console.log(`🗑️ [AZURE] Instance ${this.instanceKey} destroyed`)
  }
}

// Master Session - controla el idioma principal
class MasterSession {
  constructor(sessionId, sourceLanguage, targetLanguage, socketId) {
    this.sessionId = sessionId
    this.sourceLanguage = sourceLanguage
    this.targetLanguage = targetLanguage // SOLO UN idioma de destino para master
    this.socketId = socketId
    this.isRecording = false
    
    console.log('🎤 [MASTER] Created master session:', {
      sessionId,
      sourceLanguage,
      targetLanguage: this.targetLanguage, // Solo uno
      socketId
    })
    
    // Create or get the Azure instance for master's language pair
    this.ensureAzureInstance()
  }

  ensureAzureInstance() {
    const instanceKey = `${this.sessionId}-${this.sourceLanguage}-${this.targetLanguage}`
    let instance = azureInstances.get(instanceKey)
    
    if (!instance) {
      instance = new AzureInstance(this.sessionId, this.sourceLanguage, this.targetLanguage)
      azureInstances.set(instanceKey, instance)
      console.log(`🆕 [MASTER] Created Azure instance for master: ${instanceKey}`)
    }
    
    // Master session is also a participant of its own instance
    instance.addParticipant(this.socketId)
    return instance
  }

  startRecording() {
    console.log(`▶️ [MASTER] Ready to stream audio for session ${this.sessionId}`)
    this.isRecording = true
    // Audio chunks from frontend will trigger translation start lazily
  }

  stopRecording() {
    console.log(`⏹️ [MASTER] Stopping recording for session ${this.sessionId}`)
    this.isRecording = false
    
    const instanceKey = `${this.sessionId}-${this.sourceLanguage}-${this.targetLanguage}`
    const instance = azureInstances.get(instanceKey)
    
    if (instance) instance.stopTranslation()
  }

  destroy() {
    this.stopRecording()
    
    const instanceKey = `${this.sessionId}-${this.sourceLanguage}-${this.targetLanguage}`
    const instance = azureInstances.get(instanceKey)
    
    if (instance) {
      instance.removeParticipant(this.socketId)
      
      if (instance.shouldTerminate()) {
        instance.destroy()
        azureInstances.delete(instanceKey)
      }
    }
    
    console.log(`🗑️ [MASTER] Master session ${this.sessionId} destroyed`)
  }
}

// Mobile Participant - puede seleccionar cualquier idioma
class MobileParticipant {
  constructor(socketId, sessionId, sourceLanguage, targetLanguage, deviceId, qrId) {
    this.socketId = socketId
    this.sessionId = sessionId
    this.sourceLanguage = sourceLanguage
    this.targetLanguage = targetLanguage
    this.deviceId = deviceId
    this.qrId = qrId
    this.instanceKey = `${sessionId}-${sourceLanguage}-${targetLanguage}`
    
    console.log('📱 [MOBILE] Created mobile participant:', {
      socketId,
      sessionId,
      sourceLanguage,
      targetLanguage,
      instanceKey: this.instanceKey,
      deviceId,
      qrId
    })
    
    // Connect to the appropriate Azure instance
    this.connectToAzureInstance()
  }

  connectToAzureInstance() {
    console.log(`🔍 [MOBILE] Looking for Azure instance: ${this.instanceKey}`)
    console.log(`📊 [MOBILE] Available instances:`, Array.from(azureInstances.keys()))
    
    let instance = azureInstances.get(this.instanceKey)
    
    if (!instance) {
      // Create new Azure instance for this language pair
      instance = new AzureInstance(this.sessionId, this.sourceLanguage, this.targetLanguage)
      azureInstances.set(this.instanceKey, instance)
      console.log(`🆕 [MOBILE] Created NEW Azure instance: ${this.instanceKey}`)
      console.log(`💰 [MOBILE] Cost optimization: New language pair requires new instance`)
      
      // Don't start mock - mobile sessions wait for master to provide real audio
      console.log(`⏳ [MOBILE] New instance created, waiting for master audio...`)
    } else {
      console.log(`♻️ [MOBILE] Reusing EXISTING Azure instance: ${this.instanceKey}`)
      console.log(`💰 [MOBILE] Cost optimization: Same language pair = Same instance!`)
      console.log(`📊 [MOBILE] Instance status:`, {
        isActive: instance.isActive,
        currentParticipants: instance.participants.size,
        lastActivity: new Date(instance.lastActivity).toLocaleTimeString()
      })
    }
    
    // Add this participant to the instance
    instance.addParticipant(this.socketId)
    
    console.log(`✅ [MOBILE] Connected to instance ${this.instanceKey}, total participants: ${instance.participants.size}`)
    
    return instance
  }

  destroy() {
    const instance = azureInstances.get(this.instanceKey)
    
    if (instance) {
      const isEmpty = instance.removeParticipant(this.socketId)
      
      // If instance is empty, schedule for removal
      if (isEmpty) {
        setTimeout(() => {
          if (instance.shouldTerminate()) {
            instance.destroy()
            azureInstances.delete(this.instanceKey)
            console.log(`🗑️ [MOBILE] Auto-removed empty instance: ${this.instanceKey}`)
          }
        }, 5 * 60 * 1000) // 5 minutes
      }
    }
    
    console.log(`🗑️ [MOBILE] Mobile participant ${this.socketId} destroyed`)
  }
}

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('🔌 [SOCKET] New client connected:', socket.id)

  // Master session joins
  socket.on('join-master-session', async (data) => {
    const { sessionId, sourceLanguage, targetLanguage } = data // Solo UN targetLanguage
    
    console.log('🎤 [SOCKET] Master joining session:', {
      sessionId,
      sourceLanguage,
      targetLanguage, // Solo uno
      socketId: socket.id
    })
    
    // Create master session with single target language
    const masterSession = new MasterSession(sessionId, sourceLanguage, targetLanguage, socket.id)
    masterSessions.set(sessionId, masterSession)
    
    socket.join(`master-${sessionId}`)
    socket.join(`session-${sessionId}`)
    
    socket.emit('master-session-ready', {
      sessionId,
      targetLanguage,
      isReady: true
    })
    
    console.log(`✅ [SOCKET] Master session ready: ${sessionId}`)
  })

  // Mobile session joins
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
    
    // Create mobile participant
    const participant = new MobileParticipant(socket.id, sessionId, sourceLanguage, targetLanguage, deviceId, qrId)
    mobileParticipants.set(socket.id, participant)
    
    socket.join(`mobile-${sessionId}`)
    socket.join(`session-${sessionId}`)
    
    socket.emit('mobile-session-ready', {
      instanceKey: participant.instanceKey,
      targetLanguage,
      isActive: true
    })
    
    // Notify others
    socket.to(`session-${sessionId}`).emit('participant-joined', {
      participantCount: mobileParticipants.size,
      targetLanguage,
      isMobile: true
    })
    
    console.log(`📱 [SOCKET] Mobile participant ready: ${participant.instanceKey}`)
  })

  // Start/stop recording from master
  socket.on('start-recording', (data) => {
    const { sessionId } = data
    const masterSession = masterSessions.get(sessionId)
    
    if (masterSession && masterSession.socketId === socket.id) {
      console.log(`▶️ [SOCKET] Starting recording for session: ${sessionId}`)
      
      masterSession.startRecording()
      
      socket.emit('recording-started', { sessionId })
      socket.to(`session-${sessionId}`).emit('session-started', { sessionId })
    }
  })

  // Receive raw PCM audio chunks from master (Float32/Int16 converted on client)
  let socketChunkCount = 0
  let socketLastLogTime = 0
  
  socket.on('audio-chunk', (data) => {
    const { sessionId, sourceLanguage, targetLanguage, chunk } = data || {}
    socketChunkCount++
    
    // Log every 5 seconds
    if (Date.now() - socketLastLogTime > 5000) {
      console.log('🎵 [SOCKET] Audio streaming status:', {
        chunksReceived: socketChunkCount,
        hasSessionId: !!sessionId,
        sourceLanguage,
        targetLanguage,
        currentChunkSize: chunk ? chunk.length : 0,
        socketId: socket.id,
        timestamp: Date.now()
      })
      socketLastLogTime = Date.now()
    }
    
    if (!sessionId || !sourceLanguage || !targetLanguage || !chunk) {
      console.error('❌ [SOCKET] Invalid audio chunk data:', { sessionId, sourceLanguage, targetLanguage, hasChunk: !!chunk })
      return
    }
    
    const instanceKey = `${sessionId}-${sourceLanguage}-${targetLanguage}`
    const instance = azureInstances.get(instanceKey)
    
    if (!instance) {
      console.error('❌ [SOCKET] No Azure instance found for:', instanceKey)
      console.log('📋 [SOCKET] Available instances:', Array.from(azureInstances.keys()))
      return
    }
    
    // chunk expected as ArrayBuffer/Uint8Array with 16kHz 16-bit mono PCM
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    instance.receiveAudioChunk(buffer)
  })

  socket.on('stop-recording', (data) => {
    const { sessionId } = data
    const masterSession = masterSessions.get(sessionId)
    
    if (masterSession && masterSession.socketId === socket.id) {
      console.log(`⏹️ [SOCKET] Stopping recording for session: ${sessionId}`)
      
      masterSession.stopRecording()
      
      socket.emit('recording-stopped', { sessionId })
      socket.to(`session-${sessionId}`).emit('session-stopped', { sessionId })
    }
  })

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('🔌 [SOCKET] Client disconnected:', socket.id)
    
    // Check if this was a master session
    const masterSession = Array.from(masterSessions.entries()).find(([sessionId, session]) => session.socketId === socket.id)
    
    if (masterSession) {
      const [sessionId, session] = masterSession
      console.log(`🎤 [SOCKET] Master session disconnected: ${sessionId}`)
      
      session.destroy()
      masterSessions.delete(sessionId)
      
      socket.to(`session-${sessionId}`).emit('master-disconnected', { sessionId })
    }
    
    // Handle mobile participant disconnection
    const participant = mobileParticipants.get(socket.id)
    
    if (participant) {
      console.log(`📱 [SOCKET] Mobile participant disconnected:`, participant.instanceKey)
      
      participant.destroy()
      mobileParticipants.delete(socket.id)
      
      socket.to(`session-${participant.sessionId}`).emit('participant-left', {
        targetLanguage: participant.targetLanguage
      })
    }
  })
})

// Helper functions
function getActiveInstances() {
  const instances = []
  azureInstances.forEach((instance) => {
    instances.push({
      instanceKey: instance.instanceKey,
      sourceLanguage: instance.sourceLanguage,
      targetLanguage: instance.targetLanguage,
      participantCount: instance.participants.size,
      isActive: instance.isActive
    })
  })
  return instances
}

// REST API endpoints
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok',
    architecture: 'optimized',
    activeAzureInstances: azureInstances.size,
    activeMasterSessions: masterSessions.size,
    activeMobileParticipants: mobileParticipants.size,
    instances: getActiveInstances()
  })
})

app.get('/api/sessions/:sessionId/stats', (req, res) => {
  const { sessionId } = req.params
  
  const sessionInstances = []
  azureInstances.forEach((instance) => {
    if (instance.sessionId === sessionId) {
      sessionInstances.push({
        instanceKey: instance.instanceKey,
        sourceLanguage: instance.sourceLanguage,
        targetLanguage: instance.targetLanguage,
        participantCount: instance.participants.size,
        isActive: instance.isActive
      })
    }
  })
  
  res.json({
    sessionId,
    masterSession: masterSessions.has(sessionId),
    azureInstances: sessionInstances,
    totalParticipants: sessionInstances.reduce((total, instance) => total + instance.participantCount, 0)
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
  console.log(`🚀 [SERVER] Server running on port ${PORT}`)
  console.log(`🔌 [SERVER] WebSocket server ready for connections`)
  console.log(`💰 [SERVER] OPTIMIZED ARCHITECTURE: 1 Azure instance = 1 language pair`)
  console.log(`🎯 [SERVER] Cost optimization: Multiple users same language = Same instance`)
})
