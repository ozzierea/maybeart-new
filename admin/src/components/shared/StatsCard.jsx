import { isValidElement } from 'react'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '../../utils/helpers'

const StatsCard = ({
  title,
  value,
  change,
  changeType = 'neutral', // positive, negative, warning, neutral
  icon: Icon,
  color = 'primary', // primary, secondary, success, warning, error, purple
  link,
  onClick,
}) => {
  const colors = {
    primary: {
      bg: 'bg-primary/10',
      icon: 'text-primary',
      glow: 'hover:shadow-glow-primary',
    },
    secondary: {
      bg: 'bg-secondary/10',
      icon: 'text-secondary',
      glow: 'hover:shadow-glow-secondary',
    },
    success: {
      bg: 'bg-success/10',
      icon: 'text-success',
      glow: 'hover:shadow-glow-success',
    },
    warning: {
      bg: 'bg-warning/10',
      icon: 'text-warning',
      glow: '',
    },
    error: {
      bg: 'bg-error/10',
      icon: 'text-error',
      glow: 'hover:shadow-glow-error',
    },
    info: {
      bg: 'bg-blue-500/10',
      icon: 'text-blue-400',
      glow: '',
    },
    purple: {
      bg: 'bg-purple/10',
      icon: 'text-purple',
      glow: 'hover:shadow-glow-purple',
    },
  }

  const changeColors = {
    positive: 'text-success',
    negative: 'text-error',
    warning: 'text-warning',
    neutral: 'text-gray-400',
  }

  const colorStyle = colors[color] || colors.primary

  const CardWrapper = onClick || link ? 'button' : 'div'

  return (
    <CardWrapper
      onClick={onClick}
      className={cn(
        'bg-dark-800 border border-white/10 rounded-xl p-6 transition-all duration-300',
        'hover:border-white/20',
        (onClick || link) && 'cursor-pointer w-full text-left',
        colorStyle.glow
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-400 mb-1">{title}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
          {change && (
            <div className={cn('flex items-center gap-1 mt-2 text-sm', changeColors[changeType])}>
              {changeType === 'positive' && <TrendingUp className="w-4 h-4" />}
              {changeType === 'negative' && <TrendingDown className="w-4 h-4" />}
              <span>{change}</span>
            </div>
          )}
        </div>
        {Icon && (
          <div className={cn('p-3 rounded-xl', colorStyle.bg)}>
            {isValidElement(Icon) ? Icon : <Icon className={cn('w-6 h-6', colorStyle.icon)} />}
          </div>
        )}
      </div>
    </CardWrapper>
  )
}

export default StatsCard
