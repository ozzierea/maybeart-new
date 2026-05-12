import { isValidElement } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '../../utils/helpers'

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon: Icon,
  iconRight: IconRight,
  fullWidth = false,
  className,
  ...props
}) => {
  const baseStyles = `
    inline-flex items-center justify-center gap-2 font-medium rounded-lg
    transition-all duration-200 ease-out
    disabled:opacity-50 disabled:cursor-not-allowed
    focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-dark-900
  `

  const variants = {
    primary: `
      bg-primary text-white
      hover:bg-primary-600 hover:shadow-glow-primary
      focus:ring-primary
    `,
    secondary: `
      bg-secondary text-dark-900
      hover:bg-secondary-400 hover:shadow-glow-secondary
      focus:ring-secondary
    `,
    outline: `
      bg-transparent border border-white/20 text-white
      hover:bg-white/5 hover:border-white/40
      focus:ring-white/50
    `,
    ghost: `
      bg-transparent text-gray-400
      hover:bg-white/5 hover:text-white
      focus:ring-white/50
    `,
    danger: `
      bg-error text-white
      hover:bg-red-600 hover:shadow-glow-error
      focus:ring-error
    `,
  }

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  }

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  }

  // Render icon - handle both component references and rendered JSX elements
  const renderIcon = (IconProp) => {
    if (!IconProp) return null
    if (isValidElement(IconProp)) return IconProp
    return <IconProp className={iconSizes[size]} />
  }

  return (
    <button
      className={cn(
        baseStyles,
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <Loader2 className={cn(iconSizes[size], 'animate-spin')} />
      ) : (
        renderIcon(Icon)
      )}
      {children}
      {!loading && renderIcon(IconRight)}
    </button>
  )
}

export default Button
