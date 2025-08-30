import React from 'react'

interface BadgeProps {
  children: React.ReactNode
  className?: string
  variant?: 'default' | 'secondary' | 'destructive' | 'outline'
}

export const Badge = ({ children, className = '', variant = 'default' }: BadgeProps) => {
  const variantStyles = {
    default: {
      backgroundColor: '#059669',
      color: 'white'
    },
    secondary: {
      backgroundColor: '#f3f4f6',
      color: '#374151'
    },
    destructive: {
      backgroundColor: '#dc2626',
      color: 'white'
    },
    outline: {
      backgroundColor: 'transparent',
      color: '#374151',
      border: '1px solid #d1d5db'
    }
  }

  const baseStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    borderRadius: '9999px',
    padding: '0.25rem 0.75rem',
    fontSize: '0.75rem',
    fontWeight: '600',
    ...variantStyles[variant]
  }

  return (
    <span className={className} style={baseStyle}>
      {children}
    </span>
  )
}
