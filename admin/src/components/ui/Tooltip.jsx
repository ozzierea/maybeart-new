import { useState } from 'react'
import { cn } from '../../utils/helpers'

const Tooltip = ({
  children,
  content,
  position = 'top',
  className,
}) => {
  const [isVisible, setIsVisible] = useState(false)

  const positions = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  }

  const arrows = {
    top: 'top-full left-1/2 -translate-x-1/2 border-t-dark-600',
    bottom: 'bottom-full left-1/2 -translate-x-1/2 border-b-dark-600',
    left: 'left-full top-1/2 -translate-y-1/2 border-l-dark-600',
    right: 'right-full top-1/2 -translate-y-1/2 border-r-dark-600',
  }

  const arrowBorders = {
    top: 'border-l-transparent border-r-transparent border-b-transparent',
    bottom: 'border-l-transparent border-r-transparent border-t-transparent',
    left: 'border-t-transparent border-b-transparent border-r-transparent',
    right: 'border-t-transparent border-b-transparent border-l-transparent',
  }

  if (!content) return children

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <div
          className={cn(
            'absolute z-50 px-3 py-2 text-sm text-white bg-dark-600 rounded-lg shadow-lg whitespace-nowrap animate-fade-in',
            positions[position],
            className
          )}
        >
          {content}
          {/* Arrow */}
          <div
            className={cn(
              'absolute w-0 h-0 border-4',
              arrows[position],
              arrowBorders[position]
            )}
          />
        </div>
      )}
    </div>
  )
}

export default Tooltip
