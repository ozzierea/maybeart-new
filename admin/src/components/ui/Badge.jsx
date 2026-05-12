import { cn } from '../../utils/helpers'
import { isValidElement } from 'react'

const Badge = ({
  children,
  variant = 'gray',
  size = 'md',
  dot = false,
  icon: Icon,
  className,
}) => {
  const variants = {
    success: 'bg-success/20 text-success',
    warning: 'bg-warning/20 text-warning',
    error: 'bg-error/20 text-error',
    info: 'bg-info/20 text-info',
    primary: 'bg-primary/20 text-primary',
    secondary: 'bg-secondary/20 text-secondary',
    purple: 'bg-purple/20 text-purple',
    gold: 'bg-yellow-500/20 text-yellow-500',
    gray: 'bg-white/10 text-gray-400',
    default: 'bg-white/10 text-gray-400',
  }

  const dotColors = {
    success: 'bg-success',
    warning: 'bg-warning',
    error: 'bg-error',
    info: 'bg-info',
    primary: 'bg-primary',
    secondary: 'bg-secondary',
    purple: 'bg-purple',
    gold: 'bg-yellow-500',
    gray: 'bg-gray-400',
    default: 'bg-gray-400',
  }

  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-xs',
    lg: 'px-3 py-1.5 text-sm',
  }

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
    lg: 'w-4 h-4',
  }

  // Render icon - handle both component references and rendered JSX elements
  const renderIcon = () => {
    if (!Icon) return null
    // If it's already a rendered React element, just return it
    if (isValidElement(Icon)) return Icon
    // If it's a component, render it with the appropriate size class
    return <Icon className={iconSizes[size]} />
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-medium rounded-full',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {dot && (
        <span className={cn('w-1.5 h-1.5 rounded-full', dotColors[variant])} />
      )}
      {renderIcon()}
      {children}
    </span>
  )
}

export default Badge
