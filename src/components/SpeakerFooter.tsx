import React from 'react'
import { User } from 'lucide-react'
import { cn } from '../lib/utils'
import type { AppSettings } from '../App'

interface SpeakerFooterProps {
  settings: AppSettings
}

export default function SpeakerFooter({ settings }: SpeakerFooterProps) {
  if (!settings.showSpeakerInfo) return null

  const getStyleClasses = () => {
    switch (settings.visualizationStyle) {
      case 'overlay':
        return "glass-strong backdrop-blur-xl border-t border-white/20"
      case 'minimal':
        return "bg-white/5 border-t-2 border-green-400/30"
      case 'subtitle':
      default:
        return "bg-black/40 backdrop-blur-md border-t border-white/10"
    }
  }

  return (
    <footer className={cn("px-6 py-4", getStyleClasses())}>
      <div className="flex items-center gap-4 max-w-md">
        {/* Speaker Photo */}
        <div className="flex-shrink-0">
          {settings.speakerPhoto ? (
            <img
              src={settings.speakerPhoto}
              alt={settings.speakerName || 'Speaker'}
              className="w-12 h-12 rounded-full object-cover border-2 border-green-400/50"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center">
              <User className="w-6 h-6 text-white" />
            </div>
          )}
        </div>
        
        {/* Speaker Info */}
        <div className="min-w-0 flex-1">
          {settings.speakerName && (
            <h3 className="text-white font-semibold text-sm truncate">
              {settings.speakerName}
            </h3>
          )}
          {settings.speakerBio && (
            <p className="text-white/70 text-xs truncate mt-1">
              {settings.speakerBio}
            </p>
          )}
          {!settings.speakerName && !settings.speakerBio && (
            <p className="text-white/50 text-xs italic">
              Configure speaker info in settings
            </p>
          )}
        </div>
        
        {/* Kaption.live branding */}
        <div className="flex-shrink-0 text-right">
          <div className="text-xs text-green-400 font-medium">
            Kaption.live
          </div>
          <div className="text-xs text-white/40">
            Live Translation
          </div>
        </div>
      </div>
    </footer>
  )
}
