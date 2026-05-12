import { cn } from '../../utils/helpers'

const Card = ({
  children,
  variant = 'default',
  title,
  headerActions,
  footer,
  padding = 'md',
  hover = false,
  className,
}) => {
  const variants = {
    default: 'bg-dark-800 border-white/10',
    glass: 'bg-dark-800/80 backdrop-blur-xl border-white/10',
    elevated: 'bg-dark-800 border-white/10 hover:shadow-lg',
  }

  const paddings = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  }

  return (
    <div
      className={cn(
        'border rounded-xl transition-all duration-300',
        variants[variant],
        hover && 'hover:border-white/20',
        className
      )}
    >
      {/* Header */}
      {(title || headerActions) && (
        <div
          className={cn(
            'flex items-center justify-between border-b border-white/10',
            paddings[padding]
          )}
        >
          {title && <h3 className="text-lg font-semibold text-white">{title}</h3>}
          {headerActions && <div>{headerActions}</div>}
        </div>
      )}

      {/* Body */}
      <div className={paddings[padding]}>{children}</div>

      {/* Footer */}
      {footer && (
        <div
          className={cn(
            'border-t border-white/10',
            paddings[padding]
          )}
        >
          {footer}
        </div>
      )}
    </div>
  )
}

export default Card
