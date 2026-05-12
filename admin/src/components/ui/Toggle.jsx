import { cn } from '../../utils/helpers'

const Toggle = ({
  checked = false,
  onChange,
  label,
  description,
  disabled = false,
  className,
}) => {
  return (
    <label
      className={cn(
        'flex items-start gap-3 cursor-pointer',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    >
      <div className="relative mt-0.5">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          className="sr-only"
        />
        <div
          className={cn(
            'w-11 h-6 rounded-full transition-colors duration-200',
            checked ? 'bg-primary' : 'bg-dark-600'
          )}
        >
          <div
            className={cn(
              'absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200',
              checked ? 'translate-x-6' : 'translate-x-1'
            )}
          />
        </div>
      </div>
      {(label || description) && (
        <div className="flex flex-col">
          {label && <span className="text-sm font-medium text-white">{label}</span>}
          {description && (
            <span className="text-xs text-gray-400 mt-0.5">{description}</span>
          )}
        </div>
      )}
    </label>
  )
}

export default Toggle
