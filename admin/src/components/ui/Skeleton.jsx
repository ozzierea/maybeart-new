import { cn } from '../../utils/helpers'

const Skeleton = ({
  variant = 'text',
  width,
  height,
  count = 1,
  className,
}) => {
  const variants = {
    text: 'h-4 rounded',
    circle: 'rounded-full',
    rect: 'rounded-xl',
    table: 'h-12 rounded',
  }

  const defaultSizes = {
    text: { width: 'w-full', height: 'h-4' },
    circle: { width: 'w-10', height: 'h-10' },
    rect: { width: 'w-full', height: 'h-48' },
    table: { width: 'w-full', height: 'h-12' },
  }

  const skeletonClass = cn(
    'skeleton',
    variants[variant],
    width || defaultSizes[variant].width,
    height || defaultSizes[variant].height,
    className
  )

  if (count > 1) {
    return (
      <div className="space-y-3">
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className={skeletonClass} />
        ))}
      </div>
    )
  }

  return <div className={skeletonClass} />
}

// Preset skeleton components for common use cases
Skeleton.Card = ({ className }) => (
  <div className={cn('bg-dark-800 border border-white/10 rounded-xl p-6', className)}>
    <div className="flex items-center gap-4 mb-4">
      <Skeleton variant="circle" />
      <div className="flex-1 space-y-2">
        <Skeleton width="w-1/3" />
        <Skeleton width="w-1/4" height="h-3" />
      </div>
    </div>
    <Skeleton variant="rect" height="h-32" className="mb-4" />
    <Skeleton count={2} />
  </div>
)

Skeleton.Table = ({ rows = 5, className }) => (
  <div className={cn('space-y-2', className)}>
    {Array.from({ length: rows }).map((_, index) => (
      <div key={index} className="flex items-center gap-4">
        <Skeleton variant="circle" width="w-8" height="h-8" />
        <Skeleton className="flex-1" />
        <Skeleton width="w-20" />
        <Skeleton width="w-24" />
      </div>
    ))}
  </div>
)

Skeleton.Stats = ({ className }) => (
  <div className={cn('grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6', className)}>
    {Array.from({ length: 4 }).map((_, index) => (
      <div
        key={index}
        className="bg-dark-800 border border-white/10 rounded-xl p-6"
      >
        <Skeleton width="w-1/2" height="h-3" className="mb-3" />
        <Skeleton width="w-2/3" height="h-8" className="mb-2" />
        <Skeleton width="w-1/3" height="h-3" />
      </div>
    ))}
  </div>
)

export default Skeleton
