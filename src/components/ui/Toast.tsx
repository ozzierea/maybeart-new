import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { FiCheckCircle, FiXCircle, FiAlertTriangle, FiInfo, FiX } from 'react-icons/fi'

// Types
interface Toast {
  id: number
  message: string
  type: 'success' | 'error' | 'warning' | 'info'
  duration: number
}

interface ToastContextType {
  success: (message: string, duration?: number) => void
  error: (message: string, duration?: number) => void
  warning: (message: string, duration?: number) => void
  info: (message: string, duration?: number) => void
}

// Global toast handler ref
let globalToastHandler: ToastContextType | null = null

// Toast Context
const ToastContext = createContext<ToastContextType | null>(null)

// Toast Provider
export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([])

  const addToast = useCallback((message: string, type: Toast['type'] = 'info', duration: number = 4000) => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { id, message, type, duration }])
    return id
  }, [])

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const toastMethods: ToastContextType = {
    success: (message, duration) => addToast(message, 'success', duration),
    error: (message, duration) => addToast(message, 'error', duration),
    warning: (message, duration) => addToast(message, 'warning', duration),
    info: (message, duration) => addToast(message, 'info', duration),
  }

  // Register global handler
  useEffect(() => {
    globalToastHandler = toastMethods
    return () => {
      globalToastHandler = null
    }
  }, [addToast])

  return (
    <ToastContext.Provider value={toastMethods}>
      {children}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </ToastContext.Provider>
  )
}

// Toast Hook
export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}

// Global toast function (can be used outside React components)
export const toast: ToastContextType = {
  success: (message, duration) => {
    if (globalToastHandler) {
      globalToastHandler.success(message, duration)
    } else {
      console.warn('Toast not initialized')
    }
  },
  error: (message, duration) => {
    if (globalToastHandler) {
      globalToastHandler.error(message, duration)
    } else {
      console.warn('Toast not initialized')
    }
  },
  warning: (message, duration) => {
    if (globalToastHandler) {
      globalToastHandler.warning(message, duration)
    } else {
      console.warn('Toast not initialized')
    }
  },
  info: (message, duration) => {
    if (globalToastHandler) {
      globalToastHandler.info(message, duration)
    } else {
      console.warn('Toast not initialized')
    }
  },
}

// Toast Item Component
const ToastItem = ({ toast: toastData, onRemove }: { toast: Toast; onRemove: () => void }) => {
  const [isExiting, setIsExiting] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsExiting(true)
      setTimeout(onRemove, 300)
    }, toastData.duration || 4000)

    return () => clearTimeout(timer)
  }, [toastData.duration, onRemove])

  const handleClose = () => {
    setIsExiting(true)
    setTimeout(onRemove, 300)
  }

  const icons = {
    success: <FiCheckCircle className="w-5 h-5" />,
    error: <FiXCircle className="w-5 h-5" />,
    warning: <FiAlertTriangle className="w-5 h-5" />,
    info: <FiInfo className="w-5 h-5" />,
  }

  const styles = {
    success: {
      bg: 'bg-dark-100/95 border-green-500/30',
      icon: 'text-green-500',
      bar: 'bg-green-500',
    },
    error: {
      bg: 'bg-dark-100/95 border-red-500/30',
      icon: 'text-red-500',
      bar: 'bg-red-500',
    },
    warning: {
      bg: 'bg-dark-100/95 border-orange-500/30',
      icon: 'text-orange-500',
      bar: 'bg-orange-500',
    },
    info: {
      bg: 'bg-dark-100/95 border-primary/30',
      icon: 'text-primary',
      bar: 'bg-primary',
    },
  }

  const style = styles[toastData.type] || styles.info

  return (
    <div
      className={`
        relative flex items-start gap-3 px-4 py-3 rounded-xl border backdrop-blur-sm shadow-xl
        min-w-[320px] max-w-[420px] overflow-hidden transform transition-all duration-300 ease-out
        ${style.bg}
        ${isExiting ? 'translate-x-full opacity-0' : 'translate-x-0 opacity-100'}
      `}
    >
      {/* Icon */}
      <div className={`flex-shrink-0 mt-0.5 ${style.icon}`}>
        {icons[toastData.type]}
      </div>

      {/* Message */}
      <p className="flex-1 text-sm text-white font-medium pr-6">{toastData.message}</p>

      {/* Close Button */}
      <button
        onClick={handleClose}
        className="absolute top-3 right-3 text-gray hover:text-white transition-colors"
      >
        <FiX className="w-4 h-4" />
      </button>

      {/* Progress Bar */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10">
        <div
          className={`h-full ${style.bar}`}
          style={{
            animation: `toast-shrink ${toastData.duration || 4000}ms linear forwards`,
          }}
        />
      </div>

      {/* @ts-ignore - Next.js styled-jsx */}
      <style jsx>{`
        @keyframes toast-shrink {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </div>
  )
}

// Toast Container Component
const ToastContainer = ({ toasts, removeToast }: { toasts: Toast[]; removeToast: (id: number) => void }) => {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted || typeof window === 'undefined') return null

  return createPortal(
    <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-3">
      {toasts.map((toastItem) => (
        <ToastItem
          key={toastItem.id}
          toast={toastItem}
          onRemove={() => removeToast(toastItem.id)}
        />
      ))}
    </div>,
    document.body
  )
}

export default ToastProvider
