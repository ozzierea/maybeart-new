import { X } from 'lucide-react'
import Button from '../ui/Button'
import { cn } from '../../utils/helpers'

const BulkActions = ({
  selectedCount,
  onClear,
  actions = [],
  className,
}) => {
  if (selectedCount === 0) return null

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 p-4 bg-dark-700 border border-white/10 rounded-xl animate-slide-up',
        className
      )}
    >
      <div className="flex items-center gap-3">
        <span className="text-sm text-white">
          <span className="font-semibold text-primary">{selectedCount}</span> item
          {selectedCount !== 1 && 's'} selected
        </span>
        <button
          onClick={onClear}
          className="p-1 hover:bg-white/10 rounded transition-colors"
        >
          <X className="w-4 h-4 text-gray-400" />
        </button>
      </div>

      <div className="flex items-center gap-2">
        {actions.map((action, index) => (
          <Button
            key={index}
            variant={action.variant || 'outline'}
            size="sm"
            icon={action.icon}
            onClick={action.onClick}
            disabled={action.disabled}
          >
            {action.label}
          </Button>
        ))}
      </div>
    </div>
  )
}

export default BulkActions
