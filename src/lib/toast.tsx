'use client'
import { createContext, useContext, useState, useCallback, ReactNode } from 'react'

type ToastType = 'success' | 'error' | 'info' | 'processing'
type Toast = { id: string; message: string; type: ToastType; subtitle?: string }

const ToastContext = createContext<{
  showToast: (message: string, type?: ToastType, subtitle?: string) => void
}>({ showToast: () => {} })

export function useToast() { return useContext(ToastContext) }

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const showToast = useCallback((message: string, type: ToastType = 'info', subtitle?: string) => {
    const id = Math.random().toString(36).slice(2)
    setToasts(prev => [...prev, { id, message, type, subtitle }])
    if (type !== 'processing') {
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000)
    }
  }, [])

  const removeToast = (id: string) => setToasts(prev => prev.filter(t => t.id !== id))

  const icons: Record<ToastType, string> = {
    success:    '✅',
    error:      '❌',
    info:       '💬',
    processing: '🧠',
  }

  const colors: Record<ToastType, { bg: string; border: string; text: string }> = {
    success:    { bg: 'rgba(34,197,94,0.12)',   border: 'rgba(34,197,94,0.25)',   text: '#22c55e' },
    error:      { bg: 'rgba(239,68,68,0.12)',   border: 'rgba(239,68,68,0.25)',   text: '#ef4444' },
    info:       { bg: 'rgba(99,102,241,0.12)',  border: 'rgba(99,102,241,0.25)',  text: '#a78bfa' },
    processing: { bg: 'rgba(139,92,246,0.12)',  border: 'rgba(139,92,246,0.25)', text: '#8b5cf6' },
  }

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Toast container */}
      <div style={{
        position: 'fixed', bottom: 24, right: 24,
        display: 'flex', flexDirection: 'column', gap: 10,
        zIndex: 9999, pointerEvents: 'none',
      }}>
        {toasts.map((toast, i) => {
          const c = colors[toast.type]
          return (
            <div
              key={toast.id}
              style={{
                display: 'flex', alignItems: 'flex-start', gap: 12,
                padding: '14px 18px', borderRadius: 14, minWidth: 280, maxWidth: 360,
                background: `${c.bg}`,
                border: `1px solid ${c.border}`,
                backdropFilter: 'blur(20px)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                pointerEvents: 'all',
                animation: 'toastSlideIn 0.35s var(--ease-spring) both',
                cursor: 'pointer',
              }}
              onClick={() => removeToast(toast.id)}
            >
              {/* Icon */}
              <div style={{
                width: 32, height: 32, borderRadius: 9, flexShrink: 0,
                background: `${c.border}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16,
                animation: toast.type === 'processing' ? 'dataPulse 1.5s ease-in-out infinite' : 'none',
              }}>
                {icons[toast.type]}
              </div>

              {/* Text */}
              <div style={{ flex: 1 }}>
                <p style={{ color: '#fff', fontSize: 14, fontWeight: 600, marginBottom: toast.subtitle ? 3 : 0 }}>
                  {toast.message}
                </p>
                {toast.subtitle && (
                  <p style={{ color: '#6b7280', fontSize: 12 }}>{toast.subtitle}</p>
                )}
              </div>

              {/* Close */}
              <button style={{ color: '#4b5563', fontSize: 14, padding: 2 }}>✕</button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}