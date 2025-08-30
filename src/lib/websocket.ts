import { io, Socket } from 'socket.io-client'

class WebSocketManager {
  private socket: Socket | null = null
  private sessionId: string | null = null
  private isHost: boolean = false
  private translationInstances: Map<string, any> = new Map()
  
  connect(sessionId: string, isHost: boolean = false): Socket {
    if (this.socket?.connected && this.sessionId === sessionId) {
      return this.socket
    }
    
    this.disconnect()
    
    const serverUrl = import.meta.env.PROD 
      ? window.location.origin 
      : 'http://localhost:3001'
    
    this.socket = io(serverUrl, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    })
    
    this.sessionId = sessionId
    this.isHost = isHost
    
    this.setupEventHandlers()
    
    return this.socket
  }
  
  private setupEventHandlers() {
    if (!this.socket) return
    
    this.socket.on('connect', () => {
      console.log('WebSocket connected')
      
      if (this.isHost && this.sessionId) {
        // Host joins as controller
        this.socket!.emit('host-session', {
          sessionId: this.sessionId
        })
      }
    })
    
    this.socket.on('new-translation-instance', (data) => {
      console.log('New translation instance needed:', data)
      this.translationInstances.set(data.instanceId, data)
      
      // Notify the app that a new translation instance is needed
      window.dispatchEvent(new CustomEvent('new-translation-instance', { detail: data }))
    })
    
    this.socket.on('disconnect', () => {
      console.log('WebSocket disconnected')
    })
    
    this.socket.on('error', (error) => {
      console.error('WebSocket error:', error)
    })
  }
  
  sendTranslation(originalText: string, translations: Record<string, string>) {
    if (!this.socket || !this.sessionId) return
    
    // Send translation to each instance
    Object.entries(translations).forEach(([targetLanguage, translatedText]) => {
      const instanceKey = `${this.sessionId}-en-${targetLanguage}`
      
      this.socket!.emit('translation-text', {
        sessionId: this.sessionId,
        instanceId: instanceKey,
        originalText,
        translatedText,
        timestamp: Date.now()
      })
    })
  }
  
  sendSessionControl(action: 'start' | 'stop' | 'pause' | 'resume') {
    if (!this.socket || !this.sessionId) return
    
    this.socket.emit('session-control', {
      sessionId: this.sessionId,
      action
    })
  }
  
  getActiveInstances(): string[] {
    return Array.from(this.translationInstances.keys())
  }
  
  getRequiredLanguages(): string[] {
    const languages = new Set<string>()
    this.translationInstances.forEach(instance => {
      languages.add(instance.targetLanguage)
    })
    return Array.from(languages)
  }
  
  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
    this.sessionId = null
    this.isHost = false
    this.translationInstances.clear()
  }
  
  isConnected(): boolean {
    return this.socket?.connected || false
  }
  
  getSocket(): Socket | null {
    return this.socket
  }
}

// Singleton instance
export const wsManager = new WebSocketManager()

// Helper hooks for React components
export function useWebSocket(sessionId?: string, isHost: boolean = false) {
  if (sessionId) {
    return wsManager.connect(sessionId, isHost)
  }
  return null
}

export function useTranslationBroadcast() {
  return {
    sendTranslation: (originalText: string, translations: Record<string, string>) => {
      wsManager.sendTranslation(originalText, translations)
    },
    sendControl: (action: 'start' | 'stop' | 'pause' | 'resume') => {
      wsManager.sendSessionControl(action)
    },
    getRequiredLanguages: () => wsManager.getRequiredLanguages(),
    isConnected: () => wsManager.isConnected()
  }
}
