import * as SpeechSDK from 'microsoft-cognitiveservices-speech-sdk'

interface TranslationInstance {
  id: string
  sourceLanguage: string
  targetLanguage: string
  recognizer: SpeechSDK.TranslationRecognizer | null
  participantCount: number
  lastActivity: number
  isActive: boolean
}

interface TranslationConfig {
  sourceLanguage: string
  targetLanguages: string[]
  onTranslation: (original: string, translations: Record<string, string>) => void
  onError?: (error: Error) => void
}

class TranslationOptimizer {
  private instances: Map<string, TranslationInstance> = new Map()
  private speechConfig: SpeechSDK.SpeechTranslationConfig | null = null
  private audioConfig: SpeechSDK.AudioConfig | null = null
  private activeLanguages: Set<string> = new Set()
  private masterRecognizer: SpeechSDK.TranslationRecognizer | null = null
  
  constructor() {
    this.initializeSpeechConfig()
  }
  
  private initializeSpeechConfig() {
    const speechKey = import.meta.env.AZURE_SPEECH_KEY || ''
    const speechRegion = import.meta.env.AZURE_SPEECH_REGION || 'eastus'
    
    if (speechKey && speechRegion) {
      this.speechConfig = SpeechSDK.SpeechTranslationConfig.fromSubscription(
        speechKey,
        speechRegion
      )
      this.audioConfig = SpeechSDK.AudioConfig.fromDefaultMicrophoneInput()
    }
  }
  
  /**
   * Start optimized translation for multiple target languages
   * Only creates one recognizer for all languages to minimize API calls
   */
  async startOptimizedTranslation(config: TranslationConfig): Promise<void> {
    if (!this.speechConfig || !this.audioConfig) {
      throw new Error('Speech configuration not initialized')
    }
    
    // Stop existing recognizer if any
    this.stopAllTranslations()
    
    // Configure the recognizer for all target languages
    this.speechConfig.speechRecognitionLanguage = this.getLanguageCode(config.sourceLanguage)
    
    // Add all target languages
    config.targetLanguages.forEach(lang => {
      this.speechConfig!.addTargetLanguage(this.getLanguageCode(lang))
      this.activeLanguages.add(lang)
    })
    
    // Create a single recognizer for all languages
    this.masterRecognizer = new SpeechSDK.TranslationRecognizer(
      this.speechConfig,
      this.audioConfig
    )
    
    // Handle recognition events
    this.masterRecognizer.recognizing = (sender, event) => {
      if (event.result.reason === SpeechSDK.ResultReason.TranslatingSpeech) {
        const translations: Record<string, string> = {}
        
        // Get translations for all active languages
        this.activeLanguages.forEach(lang => {
          const langCode = this.getLanguageCode(lang)
          const translation = event.result.translations.get(langCode)
          if (translation) {
            translations[lang] = translation
          }
        })
        
        if (Object.keys(translations).length > 0) {
          config.onTranslation(event.result.text, translations)
        }
      }
    }
    
    this.masterRecognizer.recognized = (sender, event) => {
      if (event.result.reason === SpeechSDK.ResultReason.TranslatedSpeech) {
        const translations: Record<string, string> = {}
        
        this.activeLanguages.forEach(lang => {
          const langCode = this.getLanguageCode(lang)
          const translation = event.result.translations.get(langCode)
          if (translation) {
            translations[lang] = translation
          }
        })
        
        if (Object.keys(translations).length > 0) {
          config.onTranslation(event.result.text, translations)
        }
      }
    }
    
    this.masterRecognizer.canceled = (sender, event) => {
      if (event.reason === SpeechSDK.CancellationReason.Error) {
        config.onError?.(new Error(event.errorDetails))
      }
    }
    
    // Start continuous recognition
    await this.masterRecognizer.startContinuousRecognitionAsync()
  }
  
  /**
   * Add a new target language to existing translation session
   * This is optimized to reuse the existing recognizer if possible
   */
  async addTargetLanguage(language: string): Promise<void> {
    if (this.activeLanguages.has(language)) {
      return // Language already active
    }
    
    // For now, we need to restart the recognizer with the new language
    // In a production system, you might want to implement a more sophisticated
    // approach with multiple recognizers or dynamic language addition
    this.activeLanguages.add(language)
    
    // Get current config and restart with new language set
    if (this.masterRecognizer) {
      const currentLanguages = Array.from(this.activeLanguages)
      // Restart translation with updated languages
      // This would need to be coordinated with the current translation config
    }
  }
  
  /**
   * Remove a target language when no participants need it
   */
  async removeTargetLanguage(language: string): Promise<void> {
    this.activeLanguages.delete(language)
    
    // If no languages left, stop translation
    if (this.activeLanguages.size === 0) {
      this.stopAllTranslations()
    }
  }
  
  /**
   * Update participant count for optimization decisions
   */
  updateParticipantCount(language: string, count: number) {
    // Track participant counts to make optimization decisions
    // For example, prioritize languages with more participants
    // or adjust recognition parameters based on audience size
  }
  
  /**
   * Stop all translation instances
   */
  stopAllTranslations() {
    if (this.masterRecognizer) {
      this.masterRecognizer.stopContinuousRecognitionAsync()
      this.masterRecognizer.close()
      this.masterRecognizer = null
    }
    
    this.instances.clear()
    this.activeLanguages.clear()
  }
  
  /**
   * Get Azure language code from simplified language code
   */
  private getLanguageCode(lang: string): string {
    const languageMap: Record<string, string> = {
      'en': 'en-US',
      'es': 'es-ES',
      'fr': 'fr-FR',
      'de': 'de-DE',
      'it': 'it-IT',
      'pt': 'pt-BR',
      'zh': 'zh-CN',
      'ja': 'ja-JP',
      'ko': 'ko-KR',
      'ru': 'ru-RU',
      'ar': 'ar-SA',
      'hi': 'hi-IN'
    }
    
    return languageMap[lang] || lang
  }
  
  /**
   * Get optimization statistics
   */
  getStats() {
    return {
      activeLanguages: this.activeLanguages.size,
      languages: Array.from(this.activeLanguages),
      isActive: this.masterRecognizer !== null,
      instances: this.instances.size
    }
  }
  
  /**
   * Cleanup resources
   */
  dispose() {
    this.stopAllTranslations()
    this.speechConfig = null
    this.audioConfig = null
  }
}

// Singleton instance
export const translationOptimizer = new TranslationOptimizer()

// React hook for using the optimizer
export function useTranslationOptimizer() {
  return {
    startTranslation: (config: TranslationConfig) => 
      translationOptimizer.startOptimizedTranslation(config),
    addLanguage: (language: string) => 
      translationOptimizer.addTargetLanguage(language),
    removeLanguage: (language: string) => 
      translationOptimizer.removeTargetLanguage(language),
    updateParticipants: (language: string, count: number) =>
      translationOptimizer.updateParticipantCount(language, count),
    stop: () => 
      translationOptimizer.stopAllTranslations(),
    getStats: () => 
      translationOptimizer.getStats()
  }
}
