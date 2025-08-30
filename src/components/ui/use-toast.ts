import { useState } from 'react'

interface Toast {
  title: string
  description?: string
  variant?: 'default' | 'destructive'
}

// Simple toast implementation
export const useToast = () => {
  const [toasts, setToasts] = useState<Toast[]>([])

  const toast = (toastData: Toast) => {
    setToasts(prev => [...prev, toastData])
    
    // Show toast notification
    if (typeof window !== 'undefined') {
      // Simple browser notification fallback
      if (toastData.variant === 'destructive') {
        alert(`Error: ${toastData.title}\n${toastData.description || ''}`)
      } else {
        console.log(`Toast: ${toastData.title}`, toastData.description)
        
        // Create a simple toast UI element
        const toastElement = document.createElement('div')
        toastElement.style.cssText = `
          position: fixed;
          top: 20px;
          right: 20px;
          background: ${toastData.variant === 'destructive' ? '#dc2626' : '#059669'};
          color: white;
          padding: 1rem 1.5rem;
          border-radius: 0.5rem;
          box-shadow: 0 10px 20px rgba(0, 0, 0, 0.2);
          z-index: 9999;
          font-weight: 600;
          max-width: 300px;
        `
        toastElement.innerHTML = `
          <div>${toastData.title}</div>
          ${toastData.description ? `<div style="font-size: 0.875rem; margin-top: 0.25rem; opacity: 0.9;">${toastData.description}</div>` : ''}
        `
        
        document.body.appendChild(toastElement)
        
        setTimeout(() => {
          if (document.body.contains(toastElement)) {
            document.body.removeChild(toastElement)
          }
        }, 3000)
      }
    }

    // Remove from state after delay
    setTimeout(() => {
      setToasts(prev => prev.slice(1))
    }, 3000)
  }

  return { toast, toasts }
}
