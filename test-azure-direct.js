import * as sdk from 'microsoft-cognitiveservices-speech-sdk'
import dotenv from 'dotenv'

dotenv.config()

console.log('🧪 [TEST] Testing Azure Speech SDK directly...')
console.log('🔑 [TEST] Azure Key:', process.env.AZURE_SPEECH_KEY ? '***PROVIDED***' : '❌ MISSING')
console.log('🌍 [TEST] Azure Region:', process.env.AZURE_SPEECH_REGION)

async function testAzure() {
  try {
    console.log('\n1️⃣ Creating speech config...')
    const speechConfig = sdk.SpeechConfig.fromSubscription(
      process.env.AZURE_SPEECH_KEY,
      process.env.AZURE_SPEECH_REGION
    )
    speechConfig.speechRecognitionLanguage = 'en'
    console.log('✅ Speech config created')
    
    console.log('\n2️⃣ Creating translation config...')
    const translationConfig = sdk.SpeechTranslationConfig.fromSubscription(
      process.env.AZURE_SPEECH_KEY,
      process.env.AZURE_SPEECH_REGION
    )
    translationConfig.speechRecognitionLanguage = 'en'
    translationConfig.addTargetLanguage('es')
    console.log('✅ Translation config created')
    
    console.log('\n3️⃣ Creating push stream...')
    const audioFormat = sdk.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1)
    const pushStream = sdk.AudioInputStream.createPushStream(audioFormat)
    const audioConfig = sdk.AudioConfig.fromStreamInput(pushStream)
    console.log('✅ Push stream created')
    
    console.log('\n4️⃣ Creating translation recognizer...')
    const translator = new sdk.TranslationRecognizer(translationConfig, audioConfig)
    console.log('✅ Translation recognizer created')
    
    console.log('\n5️⃣ Setting up event handlers...')
    
    translator.recognizing = (s, e) => {
      const translatedText = e.result.translations.get('es') || ''
      console.log('🔄 [AZURE] Recognizing:', e.result.text, '→', translatedText)
    }
    
    translator.recognized = (s, e) => {
      if (e.result.reason === sdk.ResultReason.TranslatedSpeech) {
        const translatedText = e.result.translations.get('es') || ''
        console.log('✅ [AZURE] Final:', e.result.text, '→', translatedText)
      }
    }
    
    translator.canceled = (s, e) => {
      console.error('❌ [AZURE] Canceled:', e.errorDetails)
    }
    
    translator.sessionStarted = (s, e) => {
      console.log('🟢 [AZURE] Session started')
    }
    
    translator.sessionStopped = (s, e) => {
      console.log('⏹️ [AZURE] Session stopped')
    }
    
    console.log('✅ Event handlers set')
    
    console.log('\n6️⃣ Starting continuous recognition...')
    
    return new Promise((resolve, reject) => {
      translator.startContinuousRecognitionAsync(
        () => {
          console.log('🎉 [AZURE] Recognition started successfully!')
          
          console.log('\n7️⃣ Sending test audio data...')
          
          // Generate test audio (sine wave)
          const sampleRate = 16000
          const duration = 2 // 2 seconds
          const samples = sampleRate * duration
          const buffer = Buffer.alloc(samples * 2) // 16-bit = 2 bytes per sample
          
          for (let i = 0; i < samples; i++) {
            // Generate 440Hz sine wave (A note)
            const sample = Math.sin(2 * Math.PI * 440 * i / sampleRate) * 0.3
            const pcm = Math.round(sample * 32767)
            buffer.writeInt16LE(pcm, i * 2)
          }
          
          console.log('🎵 [TEST] Generated test audio buffer, size:', buffer.length)
          
          // Send audio in chunks
          let offset = 0
          const chunkSize = 1024
          const interval = setInterval(() => {
            if (offset < buffer.length) {
              const chunk = buffer.slice(offset, offset + chunkSize)
              pushStream.write(chunk)
              offset += chunkSize
              
              if (offset % (chunkSize * 10) === 0) {
                console.log(`📡 [TEST] Sent ${offset}/${buffer.length} bytes`)
              }
            } else {
              clearInterval(interval)
              console.log('✅ [TEST] All test audio sent')
              
              // Wait for results
              setTimeout(() => {
                console.log('🏁 [TEST] Test completed')
                translator.stopContinuousRecognitionAsync()
                pushStream.close()
                resolve()
              }, 3000)
            }
          }, 50) // Send chunk every 50ms
          
        },
        (error) => {
          console.error('❌ [AZURE] Failed to start recognition:', {
            error: error.toString(),
            details: error.details || 'No details',
            code: error.code || 'No code'
          })
          reject(error)
        }
      )
    })
    
  } catch (error) {
    console.error('💥 [TEST] Unexpected error:', error)
  }
}

console.log('\n🚀 Starting Azure test...')
testAzure().then(() => {
  console.log('\n🎉 Test completed!')
  process.exit(0)
}).catch((error) => {
  console.error('\n💥 Test failed:', error)
  process.exit(1)
})
