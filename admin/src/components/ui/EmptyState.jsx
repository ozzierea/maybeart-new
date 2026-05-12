import { isValidElement } from 'react'
import Button from './Button'
import { cn } from '../../utils/helpers'

const EmptyState = ({
  icon: Icon,
  title,
  description,
  action,
  className,
}) => {
  // Render icon - handle both component references and rendered JSX elements
  const renderIcon = () => {
    if (!Icon) return null
    if (isValidElement(Icon)) return Icon
    return <Icon className="w-12 h-12 text-gray-600" />
  }

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-12 text-center',
        className
      )}
    >
      {Icon && (
        <div className="mb-4 p-4 bg-dark-700 rounded-full">
          {renderIcon()}
        </div>
      )}
      {title && (
        <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
      )}
      {description && (
        <p className="text-gray-400 max-w-md mb-6">{description}</p>
      )}
      {action && (
        <Button
          variant="primary"
          onClick={action.onClick}
          icon={action.icon}
        >
          {action.label}
        </Button>
      )}
    </div>
  )
}

export default EmptyState
