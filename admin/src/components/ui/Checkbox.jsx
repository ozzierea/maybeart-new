import { Check, Minus } from 'lucide-react'
import { cn } from '../../utils/helpers'

const Checkbox = ({
  checked = false,
  indeterminate = false,
  onChange,
  label,
  disabled = false,
  className,
}) => {
  return (
    <label
      className={cn(
        'inline-flex items-center gap-2 cursor-pointer',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    >
      <div className="relative">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          className="sr-only"
        />
        <div
          className={cn(
            'w-5 h-5 rounded border-2 flex items-center justify-center transition-all duration-200',
            checked || indeterminate
              ? 'bg-primary border-primary'
              : 'bg-dark-700 border-white/20 hover:border-white/40'
          )}
        >
          {indeterminate ? (
            <Minus className="w-3 h-3 text-white" />
          ) : checked ? (
            <Check className="w-3 h-3 text-white" />
          ) : null}
        </div>
      </div>
      {label && <span className="text-sm text-white">{label}</span>}
    </label>
  )
}

export default Checkbox
