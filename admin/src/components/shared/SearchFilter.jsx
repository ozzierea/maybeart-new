import { Search, Filter, X } from 'lucide-react'
import { useState } from 'react'
import Input from '../ui/Input'
import Dropdown from '../ui/Dropdown'
import Button from '../ui/Button'
import { cn } from '../../utils/helpers'

const SearchFilter = ({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = [], // [{ key, label, options, value, onChange }]
  onClearFilters,
  className,
}) => {
  const [showFilters, setShowFilters] = useState(false)

  const hasActiveFilters = filters.some(
    (f) => f.value && f.value !== 'all' && f.value !== ''
  )

  return (
    <div className={cn('space-y-4', className)}>
      {/* Search and Filter Toggle */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="flex-1">
          <Input
            type="search"
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            iconLeft={Search}
          />
        </div>

        {/* Filter Toggle */}
        {filters.length > 0 && (
          <Button
            variant={hasActiveFilters ? 'primary' : 'outline'}
            icon={Filter}
            onClick={() => setShowFilters(!showFilters)}
          >
            Filters
            {hasActiveFilters && (
              <span className="ml-1 px-1.5 py-0.5 bg-white/20 rounded text-xs">
                {filters.filter((f) => f.value && f.value !== 'all').length}
              </span>
            )}
          </Button>
        )}
      </div>

      {/* Filter Dropdowns */}
      {showFilters && filters.length > 0 && (
        <div className="flex flex-wrap items-end gap-3 p-4 bg-dark-700 border border-white/10 rounded-xl animate-fade-in">
          {filters.map((filter) => (
            <div key={filter.key} className="min-w-[180px]">
              <Dropdown
                label={filter.label}
                placeholder={`Select ${filter.label}`}
                options={filter.options}
                value={filter.value}
                onChange={filter.onChange}
              />
            </div>
          ))}

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              icon={X}
              onClick={onClearFilters}
            >
              Clear all
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

export default SearchFilter
