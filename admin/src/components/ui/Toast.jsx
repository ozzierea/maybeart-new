import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'
import { cn } from '../../utils/helpers'

// Global toast handler ref
let globalToastHandler = null

// Toast Context
const ToastContext = createContext(null)

// Toast Provider
export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { id, message, type, duration }])
    return id
  }, [])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const toastMethods = {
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
export const useToast = () => {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}

// Global toast function (can be used outside React components)
export const toast = {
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
const ToastItem = ({ toast: toastData, onRemove }) => {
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
    success: <CheckCircle className="w-5 h-5" />,
    error: <XCircle className="w-5 h-5" />,
    warning: <AlertTriangle className="w-5 h-5" />,
    info: <Info className="w-5 h-5" />,
  }

  const styles = {
    success: {
      bg: 'bg-dark-800/95 border-success/30',
      icon: 'text-success',
      bar: 'bg-success',
    },
    error: {
      bg: 'bg-dark-800/95 border-error/30',
      icon: 'text-error',
      bar: 'bg-error',
    },
    warning: {
      bg: 'bg-dark-800/95 border-warning/30',
      icon: 'text-warning',
      bar: 'bg-warning',
    },
    info: {
      bg: 'bg-dark-800/95 border-primary/30',
      icon: 'text-primary',
      bar: 'bg-primary',
    },
  }

  const style = styles[toastData.type] || styles.info

  return (
    <div
      className={cn(
        'relative flex items-start gap-3 px-4 py-3 rounded-xl border backdrop-blur-sm shadow-xl min-w-[320px] max-w-[420px] overflow-hidden',
        'transform transition-all duration-300 ease-out',
        style.bg,
        isExiting ? 'translate-x-full opacity-0' : 'translate-x-0 opacity-100'
      )}
    >
      {/* Icon */}
      <div className={cn('flex-shrink-0 mt-0.5', style.icon)}>
        {icons[toastData.type]}
      </div>

      {/* Message */}
      <p className="flex-1 text-sm text-white font-medium pr-6">{toastData.message}</p>

      {/* Close Button */}
      <button
        onClick={handleClose}
        className="absolute top-3 right-3 text-gray-400 hover:text-white transition-colors"
      >
        <X className="w-4 h-4" />
      </button>

      {/* Progress Bar */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10">
        <div
          className={cn('h-full', style.bar)}
          style={{
            animation: `toast-shrink ${toastData.duration || 4000}ms linear forwards`,
          }}
        />
      </div>

      <style>{`
        @keyframes toast-shrink {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </div>
  )
}

// Toast Container Component
const ToastContainer = ({ toasts, removeToast }) => {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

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
