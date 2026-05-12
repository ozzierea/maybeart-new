import { cn } from '../../utils/helpers'

const Tabs = ({
  tabs = [],
  activeTab,
  onChange,
  variant = 'line',
  className,
}) => {
  const variants = {
    line: {
      container: 'border-b border-white/10',
      tab: 'pb-3 border-b-2 -mb-px',
      active: 'border-primary text-white',
      inactive: 'border-transparent text-gray-400 hover:text-white',
    },
    pills: {
      container: 'bg-dark-700 p-1 rounded-lg',
      tab: 'px-4 py-2 rounded-lg',
      active: 'bg-dark-600 text-white',
      inactive: 'text-gray-400 hover:text-white',
    },
  }

  const style = variants[variant]

  return (
    <div className={cn('flex gap-1 overflow-x-auto scrollbar-hide', style.container, className)}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => !tab.disabled && onChange(tab.id)}
          disabled={tab.disabled}
          className={cn(
            'flex items-center gap-2 px-4 font-medium text-sm whitespace-nowrap transition-all duration-200',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            style.tab,
            activeTab === tab.id ? style.active : style.inactive
          )}
        >
          {tab.icon && <tab.icon className="w-4 h-4" />}
          {tab.label}
          {tab.badge !== undefined && (
            <span
              className={cn(
                'px-2 py-0.5 text-xs rounded-full',
                activeTab === tab.id
                  ? 'bg-primary/20 text-primary'
                  : 'bg-white/10 text-gray-400'
              )}
            >
              {tab.badge}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

export default Tabs
