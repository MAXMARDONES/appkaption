import React, { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import * as Switch from '@radix-ui/react-switch'
import * as Slider from '@radix-ui/react-slider'
import * as Tabs from '@radix-ui/react-tabs'
import { 
  X, 
  Eye, 
  Type, 
  Palette, 
  Image as ImageIcon, 
  User, 
  Upload,
  Trash2,
  Sun,
  Moon
} from 'lucide-react'

import { colorSchemes, gradientTemplates, fontFamilies, visualizationStyles } from '../lib/utils'
import type { AppSettings } from '../App'

interface SettingsPanelProps {
  isOpen: boolean
  onClose: () => void
  settings: AppSettings
  onSettingsChange: (settings: AppSettings) => void
}

export default function SettingsPanel({ 
  isOpen, 
  onClose, 
  settings, 
  onSettingsChange 
}: SettingsPanelProps) {
  const [activeTab, setActiveTab] = useState('display')

  const updateSettings = (updates: Partial<AppSettings>) => {
    onSettingsChange({ ...settings, ...updates })
  }

  const handleFileUpload = (type: 'logo' | 'speaker' | 'background', file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const result = e.target?.result as string
      if (type === 'logo') {
        updateSettings({ customLogo: result })
      } else if (type === 'speaker') {
        updateSettings({ speakerPhoto: result })
      } else if (type === 'background') {
        updateSettings({ backgroundType: 'image', backgroundImage: result })
      }
    }
    reader.readAsDataURL(file)
  }

  const tabButtonStyle = (tabValue: string) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    width: '100%',
    padding: '0.75rem 1rem',
    borderRadius: '0.5rem',
    textAlign: 'left' as const,
    transition: 'all 0.2s ease',
    backgroundColor: activeTab === tabValue ? 'rgba(74, 222, 128, 0.2)' : 'transparent',
    color: activeTab === tabValue ? '#4ade80' : 'rgba(255, 255, 255, 0.7)',
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.875rem',
    fontWeight: '500'
  })

  const settingGroupStyle = {
    marginBottom: '2rem'
  }

  const settingLabelStyle = {
    display: 'block',
    fontWeight: '500',
    color: 'white',
    marginBottom: '0.75rem',
    fontSize: '0.875rem',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.05em'
  }

  const settingControlStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    flexWrap: 'wrap' as const,
    marginBottom: '1rem'
  }

  if (!isOpen) return null

  return (
    <Dialog.Root open={isOpen} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay 
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(4px)',
            zIndex: 1000
          }}
        />
        <Dialog.Content 
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '95%',
            maxWidth: '64rem',
            maxHeight: '90vh',
            backgroundColor: '#0f172a',
            borderRadius: '1rem',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            zIndex: 1001,
            overflow: 'hidden',
            color: 'white'
          }}
        >
          {/* Header */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1.5rem',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
          }}>
            <div>
              <Dialog.Title style={{
                fontSize: '1.5rem',
                fontWeight: 'bold',
                color: 'white',
                margin: 0
              }}>
                Settings
              </Dialog.Title>
              <Dialog.Description style={{
                color: 'rgba(255, 255, 255, 0.6)',
                marginTop: '0.25rem',
                fontSize: '0.875rem'
              }}>
                Customize your Kaption.live experience
              </Dialog.Description>
            </div>
            <Dialog.Close style={{
              padding: '0.5rem',
              borderRadius: '0.5rem',
              backgroundColor: 'transparent',
              border: 'none',
              cursor: 'pointer',
              transition: 'background-color 0.2s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <X style={{ width: '1.5rem', height: '1.5rem', color: 'rgba(255, 255, 255, 0.8)' }} />
            </Dialog.Close>
          </div>

          {/* Content */}
          <div style={{ display: 'flex', height: 'calc(90vh - 120px)' }}>
            {/* Sidebar */}
            <Tabs.Root value={activeTab} onValueChange={setActiveTab} style={{ display: 'flex', width: '100%' }}>
              <Tabs.List style={{
                display: 'flex',
                flexDirection: 'column',
                width: '16rem',
                borderRight: '1px solid rgba(255, 255, 255, 0.1)',
                padding: '1rem',
                gap: '0.5rem',
                backgroundColor: 'transparent'
              }}>
                <Tabs.Trigger 
                  value="display" 
                  style={tabButtonStyle('display')}
                  onMouseEnter={(e) => {
                    if (activeTab !== 'display') {
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== 'display') {
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }
                  }}
                >
                  <Eye style={{ width: '1.25rem', height: '1.25rem' }} />
                  Display
                </Tabs.Trigger>
                
                <Tabs.Trigger 
                  value="typography" 
                  style={tabButtonStyle('typography')}
                  onMouseEnter={(e) => {
                    if (activeTab !== 'typography') {
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== 'typography') {
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }
                  }}
                >
                  <Type style={{ width: '1.25rem', height: '1.25rem' }} />
                  Typography
                </Tabs.Trigger>
                
                <Tabs.Trigger 
                  value="theme" 
                  style={tabButtonStyle('theme')}
                  onMouseEnter={(e) => {
                    if (activeTab !== 'theme') {
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== 'theme') {
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }
                  }}
                >
                  <Palette style={{ width: '1.25rem', height: '1.25rem' }} />
                  Theme & Colors
                </Tabs.Trigger>
                
                <Tabs.Trigger 
                  value="background" 
                  style={tabButtonStyle('background')}
                  onMouseEnter={(e) => {
                    if (activeTab !== 'background') {
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== 'background') {
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }
                  }}
                >
                  <ImageIcon style={{ width: '1.25rem', height: '1.25rem' }} />
                  Background
                </Tabs.Trigger>
                
                <Tabs.Trigger 
                  value="speaker" 
                  style={tabButtonStyle('speaker')}
                  onMouseEnter={(e) => {
                    if (activeTab !== 'speaker') {
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== 'speaker') {
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }
                  }}
                >
                  <User style={{ width: '1.25rem', height: '1.25rem' }} />
                  Speaker Info
                </Tabs.Trigger>
              </Tabs.List>

              {/* Content Area */}
              <div style={{ flex: 1, overflowY: 'auto' }}>
                {/* Display Tab */}
                <Tabs.Content value="display" style={{ padding: '1.5rem' }}>
                  <div style={settingGroupStyle}>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: 'white', marginBottom: '1rem' }}>Text Visibility</h3>
                    <div style={settingControlStyle}>
                      <label style={{ color: 'rgba(255, 255, 255, 0.8)' }}>Show Original Text</label>
                      <Switch.Root
                        checked={settings.showOriginal}
                        onCheckedChange={(checked) => updateSettings({ showOriginal: checked })}
                        style={{
                          width: '2.75rem',
                          height: '1.5rem',
                          backgroundColor: settings.showOriginal ? '#4ade80' : 'rgba(255, 255, 255, 0.2)',
                          borderRadius: '1.5rem',
                          position: 'relative',
                          border: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        <Switch.Thumb style={{
                          display: 'block',
                          width: '1.25rem',
                          height: '1.25rem',
                          backgroundColor: 'white',
                          borderRadius: '50%',
                          transition: 'transform 100ms',
                          transform: settings.showOriginal ? 'translateX(1.25rem)' : 'translateX(0.125rem)',
                          willChange: 'transform'
                        }} />
                      </Switch.Root>
                    </div>
                    
                    <div style={settingControlStyle}>
                      <label style={{ color: 'rgba(255, 255, 255, 0.8)' }}>Show Translated Text</label>
                      <Switch.Root
                        checked={settings.showTranslated}
                        onCheckedChange={(checked) => updateSettings({ showTranslated: checked })}
                        style={{
                          width: '2.75rem',
                          height: '1.5rem',
                          backgroundColor: settings.showTranslated ? '#4ade80' : 'rgba(255, 255, 255, 0.2)',
                          borderRadius: '1.5rem',
                          position: 'relative',
                          border: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        <Switch.Thumb style={{
                          display: 'block',
                          width: '1.25rem',
                          height: '1.25rem',
                          backgroundColor: 'white',
                          borderRadius: '50%',
                          transition: 'transform 100ms',
                          transform: settings.showTranslated ? 'translateX(1.25rem)' : 'translateX(0.125rem)',
                          willChange: 'transform'
                        }} />
                      </Switch.Root>
                    </div>
                  </div>

                  <div style={settingGroupStyle}>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: 'white', marginBottom: '1rem' }}>Visualization Style</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem' }}>
                      {Object.entries(visualizationStyles).map(([key, style]) => (
                        <button
                          key={key}
                          onClick={() => updateSettings({ visualizationStyle: key as keyof typeof visualizationStyles })}
                          style={{
                            padding: '1rem',
                            borderRadius: '0.5rem',
                            border: settings.visualizationStyle === key ? '1px solid #4ade80' : '1px solid rgba(255, 255, 255, 0.1)',
                            backgroundColor: settings.visualizationStyle === key ? 'rgba(74, 222, 128, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                            textAlign: 'left',
                            transition: 'all 0.2s ease',
                            cursor: 'pointer'
                          }}
                          onMouseEnter={(e) => {
                            if (settings.visualizationStyle !== key) {
                              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)'
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (settings.visualizationStyle !== key) {
                              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)'
                            }
                          }}
                        >
                          <div style={{ fontWeight: '500', color: 'white' }}>{style.name}</div>
                          <div style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.6)', marginTop: '0.25rem' }}>{style.description}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={settingGroupStyle}>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: 'white', marginBottom: '1rem' }}>Text Behavior</h3>
                    <div style={settingControlStyle}>
                      <div>
                        <label style={{ color: 'rgba(255, 255, 255, 0.8)', display: 'block' }}>Keep Text History</label>
                        <p style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.5)' }}>Show previous translations above current text</p>
                      </div>
                      <Switch.Root
                        checked={settings.textHistory}
                        onCheckedChange={(checked) => updateSettings({ textHistory: checked })}
                        style={{
                          width: '2.75rem',
                          height: '1.5rem',
                          backgroundColor: settings.textHistory ? '#4ade80' : 'rgba(255, 255, 255, 0.2)',
                          borderRadius: '1.5rem',
                          position: 'relative',
                          border: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        <Switch.Thumb style={{
                          display: 'block',
                          width: '1.25rem',
                          height: '1.25rem',
                          backgroundColor: 'white',
                          borderRadius: '50%',
                          transition: 'transform 100ms',
                          transform: settings.textHistory ? 'translateX(1.25rem)' : 'translateX(0.125rem)',
                          willChange: 'transform'
                        }} />
                      </Switch.Root>
                    </div>
                  </div>

                  <div style={settingGroupStyle}>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: 'white', marginBottom: '1rem' }}>Text Position</h3>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      {(['top', 'center', 'bottom'] as const).map((position) => (
                        <button
                          key={position}
                          onClick={() => updateSettings({ textPosition: position })}
                          style={{
                            padding: '0.5rem 1rem',
                            borderRadius: '0.5rem',
                            textTransform: 'capitalize',
                            transition: 'all 0.2s ease',
                            backgroundColor: settings.textPosition === position ? '#4ade80' : 'rgba(255, 255, 255, 0.1)',
                            color: settings.textPosition === position ? 'black' : 'white',
                            border: 'none',
                            cursor: 'pointer'
                          }}
                          onMouseEnter={(e) => {
                            if (settings.textPosition !== position) {
                              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)'
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (settings.textPosition !== position) {
                              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)'
                            }
                          }}
                        >
                          {position}
                        </button>
                      ))}
                    </div>
                  </div>
                </Tabs.Content>

                {/* Typography Tab */}
                <Tabs.Content value="typography" style={{ padding: '1.5rem' }}>
                  <div style={settingGroupStyle}>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: 'white', marginBottom: '1rem' }}>Font Family</h3>
                    <select
                      value={settings.fontFamily}
                      onChange={(e) => updateSettings({ fontFamily: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        borderRadius: '0.5rem',
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        color: 'white',
                        fontSize: '0.875rem'
                      }}
                    >
                      {fontFamilies.map((font) => (
                        <option key={font.value} value={font.value} style={{ backgroundColor: '#1e293b', color: 'white' }}>
                          {font.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={settingGroupStyle}>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: 'white', marginBottom: '1rem' }}>Font Sizes</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      <div>
                        <label style={{ color: 'rgba(255, 255, 255, 0.8)', display: 'block', marginBottom: '0.5rem' }}>
                          Original Text Size: {settings.originalFontSize}px
                        </label>
                        <Slider.Root
                          value={[settings.originalFontSize]}
                          onValueChange={([value]) => updateSettings({ originalFontSize: value })}
                          max={72}
                          min={16}
                          step={2}
                          style={{
                            position: 'relative',
                            display: 'flex',
                            alignItems: 'center',
                            userSelect: 'none',
                            touchAction: 'none',
                            width: '100%',
                            height: '1.25rem'
                          }}
                        >
                          <Slider.Track style={{
                            backgroundColor: 'rgba(255, 255, 255, 0.2)',
                            position: 'relative',
                            flexGrow: 1,
                            borderRadius: '0.25rem',
                            height: '0.5rem'
                          }}>
                            <Slider.Range style={{
                              position: 'absolute',
                              backgroundColor: '#4ade80',
                              borderRadius: '0.25rem',
                              height: '100%'
                            }} />
                          </Slider.Track>
                          <Slider.Thumb style={{
                            display: 'block',
                            width: '1.25rem',
                            height: '1.25rem',
                            backgroundColor: '#4ade80',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                            borderRadius: '50%',
                            cursor: 'pointer',
                            border: 'none'
                          }} />
                        </Slider.Root>
                      </div>

                      <div>
                        <label style={{ color: 'rgba(255, 255, 255, 0.8)', display: 'block', marginBottom: '0.5rem' }}>
                          Translated Text Size: {settings.translatedFontSize}px
                        </label>
                        <Slider.Root
                          value={[settings.translatedFontSize]}
                          onValueChange={([value]) => updateSettings({ translatedFontSize: value })}
                          max={72}
                          min={16}
                          step={2}
                          style={{
                            position: 'relative',
                            display: 'flex',
                            alignItems: 'center',
                            userSelect: 'none',
                            touchAction: 'none',
                            width: '100%',
                            height: '1.25rem'
                          }}
                        >
                          <Slider.Track style={{
                            backgroundColor: 'rgba(255, 255, 255, 0.2)',
                            position: 'relative',
                            flexGrow: 1,
                            borderRadius: '0.25rem',
                            height: '0.5rem'
                          }}>
                            <Slider.Range style={{
                              position: 'absolute',
                              backgroundColor: '#4ade80',
                              borderRadius: '0.25rem',
                              height: '100%'
                            }} />
                          </Slider.Track>
                          <Slider.Thumb style={{
                            display: 'block',
                            width: '1.25rem',
                            height: '1.25rem',
                            backgroundColor: '#4ade80',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                            borderRadius: '50%',
                            cursor: 'pointer',
                            border: 'none'
                          }} />
                        </Slider.Root>
                      </div>
                    </div>
                  </div>
                </Tabs.Content>

                {/* Theme Tab */}
                <Tabs.Content value="theme" style={{ padding: '1.5rem' }}>
                  <div style={settingGroupStyle}>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: 'white', marginBottom: '1rem' }}>Theme Mode</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <button
                        onClick={() => updateSettings({ darkMode: true })}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          padding: '0.5rem 1rem',
                          borderRadius: '0.5rem',
                          transition: 'all 0.2s ease',
                          backgroundColor: settings.darkMode ? '#4ade80' : 'rgba(255, 255, 255, 0.1)',
                          color: settings.darkMode ? 'black' : 'white',
                          border: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        <Moon style={{ width: '1rem', height: '1rem' }} />
                        Dark
                      </button>
                      <button
                        onClick={() => updateSettings({ darkMode: false })}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          padding: '0.5rem 1rem',
                          borderRadius: '0.5rem',
                          transition: 'all 0.2s ease',
                          backgroundColor: !settings.darkMode ? '#4ade80' : 'rgba(255, 255, 255, 0.1)',
                          color: !settings.darkMode ? 'black' : 'white',
                          border: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        <Sun style={{ width: '1rem', height: '1rem' }} />
                        Light
                      </button>
                    </div>
                  </div>

                  <div style={settingGroupStyle}>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: 'white', marginBottom: '1rem' }}>Color Scheme</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
                      {Object.entries(colorSchemes).map(([key, scheme]) => (
                        <button
                          key={key}
                          onClick={() => updateSettings({ colorScheme: key as keyof typeof colorSchemes })}
                          style={{
                            padding: '1rem',
                            borderRadius: '0.5rem',
                            border: settings.colorScheme === key ? '1px solid #4ade80' : '1px solid rgba(255, 255, 255, 0.1)',
                            backgroundColor: settings.colorScheme === key ? 'rgba(74, 222, 128, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                            textAlign: 'left',
                            transition: 'all 0.2s ease',
                            cursor: 'pointer'
                          }}
                          onMouseEnter={(e) => {
                            if (settings.colorScheme !== key) {
                              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)'
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (settings.colorScheme !== key) {
                              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)'
                            }
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                            <div 
                              style={{ 
                                width: '1rem', 
                                height: '1rem', 
                                borderRadius: '50%',
                                backgroundColor: scheme.primary 
                              }}
                            />
                            <span style={{ fontWeight: '500', color: 'white' }}>{scheme.name}</span>
                          </div>
                          <div style={{ display: 'flex', gap: '0.25rem' }}>
                            <div 
                              style={{ 
                                width: '0.75rem', 
                                height: '0.75rem', 
                                borderRadius: '50%',
                                backgroundColor: scheme.primary 
                              }}
                            />
                            <div 
                              style={{ 
                                width: '0.75rem', 
                                height: '0.75rem', 
                                borderRadius: '50%',
                                backgroundColor: scheme.secondary 
                              }}
                            />
                            <div 
                              style={{ 
                                width: '0.75rem', 
                                height: '0.75rem', 
                                borderRadius: '50%',
                                backgroundColor: scheme.accent 
                              }}
                            />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </Tabs.Content>

                {/* Background Tab */}
                <Tabs.Content value="background" style={{ padding: '1.5rem' }}>
                  <div style={settingGroupStyle}>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: 'white', marginBottom: '1rem' }}>Background Type</h3>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                      {(['solid', 'gradient', 'image'] as const).map((type) => (
                        <button
                          key={type}
                          onClick={() => updateSettings({ backgroundType: type })}
                          style={{
                            padding: '0.5rem 1rem',
                            borderRadius: '0.5rem',
                            textTransform: 'capitalize',
                            transition: 'all 0.2s ease',
                            backgroundColor: settings.backgroundType === type ? '#4ade80' : 'rgba(255, 255, 255, 0.1)',
                            color: settings.backgroundType === type ? 'black' : 'white',
                            border: 'none',
                            cursor: 'pointer'
                          }}
                        >
                          {type}
                        </button>
                      ))}
                    </div>

                    {settings.backgroundType === 'gradient' && (
                      <div>
                        <h4 style={{ color: 'rgba(255, 255, 255, 0.8)', marginBottom: '0.75rem' }}>Gradient Templates</h4>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
                          {gradientTemplates.map((template, index) => (
                            <button
                              key={index}
                              onClick={() => updateSettings({ backgroundGradient: template.gradient })}
                              style={{
                                padding: '0.75rem',
                                borderRadius: '0.5rem',
                                border: settings.backgroundGradient === template.gradient ? '1px solid #4ade80' : '1px solid rgba(255, 255, 255, 0.1)',
                                textAlign: 'left',
                                transition: 'all 0.2s ease',
                                position: 'relative',
                                overflow: 'hidden',
                                background: template.gradient,
                                cursor: 'pointer'
                              }}
                            >
                              <div style={{ 
                                position: 'relative', 
                                zIndex: 10, 
                                backgroundColor: 'rgba(0, 0, 0, 0.5)', 
                                borderRadius: '0.25rem', 
                                padding: '0.5rem' 
                              }}>
                                <span style={{ color: 'white', fontSize: '0.875rem', fontWeight: '500' }}>
                                  {template.name}
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {settings.backgroundType === 'image' && (
                      <div>
                        <h4 style={{ color: 'rgba(255, 255, 255, 0.8)', marginBottom: '0.75rem' }}>Background Image</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                          <div style={{
                            border: '2px dashed rgba(255, 255, 255, 0.2)',
                            borderRadius: '0.5rem',
                            padding: '1.5rem',
                            textAlign: 'center'
                          }}>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0]
                                if (file) handleFileUpload('background', file)
                              }}
                              style={{ display: 'none' }}
                              id="background-upload"
                            />
                            <label htmlFor="background-upload" style={{ cursor: 'pointer' }}>
                              <Upload style={{ width: '2rem', height: '2rem', color: 'rgba(255, 255, 255, 0.4)', margin: '0 auto 0.5rem' }} />
                              <p style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Click to upload background image</p>
                            </label>
                          </div>
                          
                          {settings.backgroundImage && (
                            <button
                              onClick={() => updateSettings({ backgroundImage: null, backgroundType: 'solid' })}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '0.5rem 0.75rem',
                                borderRadius: '0.5rem',
                                backgroundColor: 'rgba(239, 68, 68, 0.2)',
                                color: '#f87171',
                                border: 'none',
                                cursor: 'pointer',
                                transition: 'background-color 0.2s ease'
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.3)'}
                              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.2)'}
                            >
                              <Trash2 style={{ width: '1rem', height: '1rem' }} />
                              Remove Background
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={settingGroupStyle}>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: 'white', marginBottom: '1rem' }}>Custom Logo</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <div style={{
                        border: '2px dashed rgba(255, 255, 255, 0.2)',
                        borderRadius: '0.5rem',
                        padding: '1.5rem',
                        textAlign: 'center'
                      }}>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) handleFileUpload('logo', file)
                          }}
                          style={{ display: 'none' }}
                          id="logo-upload"
                        />
                        <label htmlFor="logo-upload" style={{ cursor: 'pointer' }}>
                          <Upload style={{ width: '2rem', height: '2rem', color: 'rgba(255, 255, 255, 0.4)', margin: '0 auto 0.5rem' }} />
                          <p style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Click to upload custom logo</p>
                        </label>
                      </div>
                      
                      {settings.customLogo && (
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.75rem',
                          backgroundColor: 'rgba(255, 255, 255, 0.05)',
                          borderRadius: '0.5rem'
                        }}>
                          <img 
                            src={settings.customLogo} 
                            alt="Custom logo" 
                            style={{ height: '2rem', objectFit: 'contain' }}
                          />
                          <button
                            onClick={() => updateSettings({ customLogo: null })}
                            style={{
                              padding: '0.25rem',
                              borderRadius: '0.25rem',
                              color: '#f87171',
                              backgroundColor: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              transition: 'background-color 0.2s ease'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.2)'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                          >
                            <Trash2 style={{ width: '1rem', height: '1rem' }} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </Tabs.Content>

                {/* Speaker Tab */}
                <Tabs.Content value="speaker" style={{ padding: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
                    <div>
                      <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: 'white' }}>Show Speaker Info</h3>
                      <p style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.875rem' }}>Display speaker information in footer</p>
                    </div>
                    <Switch.Root
                      checked={settings.showSpeakerInfo}
                      onCheckedChange={(checked) => updateSettings({ showSpeakerInfo: checked })}
                      style={{
                        width: '2.75rem',
                        height: '1.5rem',
                        backgroundColor: settings.showSpeakerInfo ? '#4ade80' : 'rgba(255, 255, 255, 0.2)',
                        borderRadius: '1.5rem',
                        position: 'relative',
                        border: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      <Switch.Thumb style={{
                        display: 'block',
                        width: '1.25rem',
                        height: '1.25rem',
                        backgroundColor: 'white',
                        borderRadius: '50%',
                        transition: 'transform 100ms',
                        transform: settings.showSpeakerInfo ? 'translateX(1.25rem)' : 'translateX(0.125rem)',
                        willChange: 'transform'
                      }} />
                    </Switch.Root>
                  </div>

                  {settings.showSpeakerInfo && (
                    <>
                      <div style={settingGroupStyle}>
                        <h4 style={{ color: 'rgba(255, 255, 255, 0.8)', marginBottom: '0.75rem' }}>Speaker Photo</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                          <div style={{
                            border: '2px dashed rgba(255, 255, 255, 0.2)',
                            borderRadius: '0.5rem',
                            padding: '1.5rem',
                            textAlign: 'center'
                          }}>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0]
                                if (file) handleFileUpload('speaker', file)
                              }}
                              style={{ display: 'none' }}
                              id="speaker-upload"
                            />
                            <label htmlFor="speaker-upload" style={{ cursor: 'pointer' }}>
                              <Upload style={{ width: '2rem', height: '2rem', color: 'rgba(255, 255, 255, 0.4)', margin: '0 auto 0.5rem' }} />
                              <p style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Click to upload speaker photo</p>
                            </label>
                          </div>
                          
                          {settings.speakerPhoto && (
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '0.75rem',
                              backgroundColor: 'rgba(255, 255, 255, 0.05)',
                              borderRadius: '0.5rem'
                            }}>
                              <img 
                                src={settings.speakerPhoto} 
                                alt="Speaker" 
                                style={{ width: '3rem', height: '3rem', borderRadius: '50%', objectFit: 'cover' }}
                              />
                              <button
                                onClick={() => updateSettings({ speakerPhoto: null })}
                                style={{
                                  padding: '0.25rem',
                                  borderRadius: '0.25rem',
                                  color: '#f87171',
                                  backgroundColor: 'transparent',
                                  border: 'none',
                                  cursor: 'pointer',
                                  transition: 'background-color 0.2s ease'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.2)'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                              >
                                <Trash2 style={{ width: '1rem', height: '1rem' }} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={settingGroupStyle}>
                        <label style={{ color: 'rgba(255, 255, 255, 0.8)', display: 'block', marginBottom: '0.5rem' }}>Speaker Name</label>
                        <input
                          type="text"
                          value={settings.speakerName}
                          onChange={(e) => updateSettings({ speakerName: e.target.value })}
                          placeholder="Enter speaker name..."
                          style={{
                            width: '100%',
                            padding: '0.75rem',
                            borderRadius: '0.5rem',
                            backgroundColor: 'rgba(255, 255, 255, 0.1)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            color: 'white',
                            fontSize: '0.875rem'
                          }}
                        />
                      </div>

                      <div style={settingGroupStyle}>
                        <label style={{ color: 'rgba(255, 255, 255, 0.8)', display: 'block', marginBottom: '0.5rem' }}>Speaker Bio</label>
                        <textarea
                          value={settings.speakerBio}
                          onChange={(e) => updateSettings({ speakerBio: e.target.value })}
                          placeholder="Enter speaker bio..."
                          rows={3}
                          style={{
                            width: '100%',
                            padding: '0.75rem',
                            borderRadius: '0.5rem',
                            backgroundColor: 'rgba(255, 255, 255, 0.1)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            color: 'white',
                            fontSize: '0.875rem',
                            resize: 'none'
                          }}
                        />
                      </div>
                    </>
                  )}
                </Tabs.Content>
              </div>
            </Tabs.Root>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}