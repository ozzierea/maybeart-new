import { cn } from '../../utils/helpers'

const Input = ({
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
  error,
  disabled = false,
  iconLeft: IconLeft,
  iconRight: IconRight,
  onIconRightClick,
  className,
  ...props
}) => {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-300 mb-2">
          {label}
        </label>
      )}
      <div className="relative">
        {IconLeft && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
            <IconLeft className="w-5 h-5" />
          </div>
        )}
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={cn(
            'w-full bg-dark-700 border rounded-xl px-4 py-2.5 text-white placeholder-gray-500',
            'transition-all duration-200',
            'focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            IconLeft && 'pl-12',
            IconRight && 'pr-12',
            error ? 'border-error' : 'border-white/10',
            className
          )}
          {...props}
        />
        {IconRight && (
          <button
            type="button"
            onClick={onIconRightClick}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
            tabIndex={-1}
          >
            <IconRight className="w-5 h-5" />
          </button>
        )}
      </div>
      {error && (
        <p className="mt-1.5 text-sm text-error">{error}</p>
      )}
    </div>
  )
}

export default Input
