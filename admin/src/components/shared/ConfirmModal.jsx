import { AlertTriangle, Trash2, Ban, CheckCircle } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import { cn } from '../../utils/helpers'

const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger', // danger, warning, success, ban, primary, default
  loading = false,
}) => {
  const variants = {
    danger: {
      icon: Trash2,
      iconBg: 'bg-error/10',
      iconColor: 'text-error',
      buttonVariant: 'danger',
    },
    warning: {
      icon: AlertTriangle,
      iconBg: 'bg-warning/10',
      iconColor: 'text-warning',
      buttonVariant: 'primary',
    },
    success: {
      icon: CheckCircle,
      iconBg: 'bg-success/10',
      iconColor: 'text-success',
      buttonVariant: 'primary',
    },
    ban: {
      icon: Ban,
      iconBg: 'bg-error/10',
      iconColor: 'text-error',
      buttonVariant: 'danger',
    },
    primary: {
      icon: CheckCircle,
      iconBg: 'bg-primary/10',
      iconColor: 'text-primary',
      buttonVariant: 'primary',
    },
    default: {
      icon: AlertTriangle,
      iconBg: 'bg-white/10',
      iconColor: 'text-gray-400',
      buttonVariant: 'outline',
    },
  }

  const style = variants[variant] || variants.danger
  const Icon = style.icon

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <div className="text-center">
        {/* Icon */}
        <div
          className={cn(
            'w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4',
            style.iconBg
          )}
        >
          <Icon className={cn('w-8 h-8', style.iconColor)} />
        </div>

        {/* Title */}
        <h3 className="text-xl font-semibold text-white mb-2">{title}</h3>

        {/* Message */}
        <p className="text-gray-400 mb-6">{message}</p>

        {/* Actions */}
        <div className="flex gap-3 justify-center">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {cancelText}
          </Button>
          <Button
            variant={style.buttonVariant}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export default ConfirmModal
