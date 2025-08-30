import React from 'react'

interface SwitchProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  className?: string
}

export const Switch = ({ checked, onCheckedChange, className = '' }: SwitchProps) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={className}
      onClick={() => onCheckedChange(!checked)}
      style={{
        width: '2.75rem',
        height: '1.5rem',
        backgroundColor: checked ? '#059669' : '#d1d5db',
        borderRadius: '1.5rem',
        position: 'relative',
        border: 'none',
        cursor: 'pointer',
        transition: 'background-color 0.2s ease',
        outline: 'none'
      }}
      onFocus={(e) => {
        e.currentTarget.style.boxShadow = '0 0 0 2px rgba(5, 150, 105, 0.2)'
      }}
      onBlur={(e) => {
        e.currentTarget.style.boxShadow = 'none'
      }}
    >
      <span
        style={{
          display: 'block',
          width: '1.25rem',
          height: '1.25rem',
          backgroundColor: 'white',
          borderRadius: '50%',
          transition: 'transform 0.2s ease',
          transform: checked ? 'translateX(1.25rem)' : 'translateX(0.125rem)',
          position: 'absolute',
          top: '0.125rem',
          boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)'
        }}
      />
    </button>
  )
}
