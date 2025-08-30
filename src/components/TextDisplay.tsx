import React from 'react'
import { cn } from '../lib/utils'
import type { AppSettings } from '../App'

interface TextEntry {
  id: string
  original: string
  translated: string
  timestamp: number
}

interface TextDisplayProps {
  settings: AppSettings
  currentText: { original: string; translated: string }
  textHistory: TextEntry[]
  isRecording: boolean
}

export default function TextDisplay({ 
  settings, 
  currentText, 
  textHistory, 
  isRecording 
}: TextDisplayProps) {
  const renderSubtitleStyle = () => (
    <div 
      className="flex flex-col gap-6 w-full px-6"
      style={{
        maxWidth: '72rem',
        margin: '0 auto',
        justifyContent: settings.textPosition === 'top' ? 'flex-start' : 
                       settings.textPosition === 'bottom' ? 'flex-end' : 'center'
      }}
    >
      {/* History */}
      {settings.textHistory && textHistory.length > 0 && (
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {textHistory.map((entry) => (
            <div key={entry.id} className="space-y-2 opacity-60">
              {settings.showOriginal && (
                <div className="text-center">
                  <p 
                    className="text-white/90 leading-relaxed"
                    style={{ fontSize: `${settings.originalFontSize * 0.8}px` }}
                  >
                    {entry.original}
                  </p>
                </div>
              )}
              {settings.showTranslated && (
                <div className="text-center">
                  <p 
                    className="text-green-400 font-semibold leading-relaxed"
                    style={{ fontSize: `${settings.translatedFontSize * 0.8}px` }}
                  >
                    {entry.translated}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      
      {/* Current Text */}
      <div className="space-y-4">
        {settings.showOriginal && (
          <div className="text-center">
            <p 
              className={cn(
                "text-white leading-relaxed transition-all duration-300",
                currentText.original ? "opacity-100" : "opacity-50 italic"
              )}
              style={{ fontSize: `${settings.originalFontSize}px` }}
            >
              {currentText.original || "Speak to see live translation..."}
            </p>
          </div>
        )}
        
        {settings.showTranslated && (
          <div className="text-center">
            <p 
              className={cn(
                "text-green-400 font-semibold leading-relaxed transition-all duration-300",
                currentText.translated ? "opacity-100" : "opacity-50 italic"
              )}
              style={{ fontSize: `${settings.translatedFontSize}px` }}
            >
              {currentText.translated || "Translation will appear here"}
            </p>
          </div>
        )}
      </div>
    </div>
  )

  const renderOverlayStyle = () => (
    <div className={cn(
      "flex flex-col gap-6 w-full max-w-6xl mx-auto px-6",
      settings.textPosition === 'top' && "justify-start",
      settings.textPosition === 'center' && "justify-center", 
      settings.textPosition === 'bottom' && "justify-end"
    )}>
      {/* History */}
      {settings.textHistory && textHistory.length > 0 && (
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {textHistory.map((entry) => (
            <div key={entry.id} className="space-y-3 opacity-60">
              {settings.showOriginal && (
                <div className="glass rounded-2xl p-6 backdrop-blur-lg border border-white/10">
                  <p 
                    className="text-white/90 text-center leading-relaxed"
                    style={{ fontSize: `${settings.originalFontSize * 0.8}px` }}
                  >
                    {entry.original}
                  </p>
                </div>
              )}
              {settings.showTranslated && (
                <div className="glass-strong rounded-2xl p-6 backdrop-blur-xl border-2 border-green-400/30 bg-green-400/5">
                  <p 
                    className="text-green-300 font-semibold text-center leading-relaxed"
                    style={{ fontSize: `${settings.translatedFontSize * 0.8}px` }}
                  >
                    {entry.translated}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      
      {/* Current Text */}
      <div className="space-y-6">
        {settings.showOriginal && (
          <div className={cn(
            "glass rounded-2xl p-8 backdrop-blur-lg border border-white/20 transition-all duration-500",
            currentText.original ? "animate-pulse-glow" : "",
            isRecording ? "border-green-400/50" : ""
          )}>
            <p 
              className={cn(
                "text-white text-center leading-relaxed transition-all duration-300",
                currentText.original ? "opacity-100" : "opacity-50 italic"
              )}
              style={{ fontSize: `${settings.originalFontSize}px` }}
            >
              {currentText.original || "Speak to see live translation..."}
            </p>
          </div>
        )}
        
        {settings.showTranslated && (
          <div className={cn(
            "glass-strong rounded-2xl p-8 backdrop-blur-xl border-2 border-green-400/50 bg-green-400/10 transition-all duration-500",
            currentText.translated ? "animate-pulse-glow shadow-2xl shadow-green-400/20" : ""
          )}>
            <p 
              className={cn(
                "text-green-300 font-semibold text-center leading-relaxed transition-all duration-300",
                currentText.translated ? "opacity-100 text-shimmer" : "opacity-50 italic"
              )}
              style={{ fontSize: `${settings.translatedFontSize}px` }}
            >
              {currentText.translated || "Translation will appear here"}
            </p>
          </div>
        )}
      </div>
    </div>
  )

  const renderMinimalStyle = () => (
    <div className={cn(
      "flex flex-col gap-8 w-full max-w-4xl mx-auto px-6",
      settings.textPosition === 'top' && "justify-start",
      settings.textPosition === 'center' && "justify-center",
      settings.textPosition === 'bottom' && "justify-end"
    )}>
      {/* History */}
      {settings.textHistory && textHistory.length > 0 && (
        <div className="space-y-6 max-h-96 overflow-y-auto">
          {textHistory.map((entry) => (
            <div key={entry.id} className="space-y-3 opacity-60 border-l-2 border-white/10 pl-6">
              {settings.showOriginal && (
                <p 
                  className="text-white/80 leading-relaxed"
                  style={{ fontSize: `${settings.originalFontSize * 0.8}px` }}
                >
                  {entry.original}
                </p>
              )}
              {settings.showTranslated && (
                <p 
                  className="text-green-400 font-medium leading-relaxed"
                  style={{ fontSize: `${settings.translatedFontSize * 0.8}px` }}
                >
                  {entry.translated}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
      
      {/* Current Text */}
      <div className="space-y-8">
        {settings.showOriginal && (
          <div className={cn(
            "transition-all duration-300",
            isRecording ? "border-l-4 border-green-400 pl-6" : "border-l-2 border-white/20 pl-6"
          )}>
            <p 
              className={cn(
                "text-white leading-relaxed transition-all duration-300",
                currentText.original ? "opacity-100" : "opacity-50 italic"
              )}
              style={{ fontSize: `${settings.originalFontSize}px` }}
            >
              {currentText.original || "Speak to see live translation..."}
            </p>
          </div>
        )}
        
        {settings.showTranslated && (
          <div className="border-l-4 border-green-400 pl-6">
            <p 
              className={cn(
                "text-green-400 font-medium leading-relaxed transition-all duration-300",
                currentText.translated ? "opacity-100" : "opacity-50 italic"
              )}
              style={{ fontSize: `${settings.translatedFontSize}px` }}
            >
              {currentText.translated || "Translation will appear here"}
            </p>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="h-full flex items-center justify-center p-8">
      {settings.visualizationStyle === 'subtitle' && renderSubtitleStyle()}
      {settings.visualizationStyle === 'overlay' && renderOverlayStyle()}
      {settings.visualizationStyle === 'minimal' && renderMinimalStyle()}
    </div>
  )
}
