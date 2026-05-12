import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Check, X, Search } from 'lucide-react'
import { cn } from '../../utils/helpers'

const Dropdown = ({
  label,
  placeholder = 'Select option',
  options = [],
  value,
  onChange,
  multiple = false,
  searchable = false,
  disabled = false,
  error,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const dropdownRef = useRef(null)

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false)
        setSearchQuery('')
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filteredOptions = searchable
    ? options.filter((opt) =>
        opt.label.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : options

  const selectedOption = multiple
    ? options.filter((opt) => value?.includes(opt.value))
    : options.find((opt) => opt.value === value)

  const handleSelect = (optionValue) => {
    if (multiple) {
      const newValue = value?.includes(optionValue)
        ? value.filter((v) => v !== optionValue)
        : [...(value || []), optionValue]
      onChange(newValue)
    } else {
      onChange(optionValue)
      setIsOpen(false)
      setSearchQuery('')
    }
  }

  const clearSelection = (e) => {
    e.stopPropagation()
    onChange(multiple ? [] : null)
  }

  const displayValue = () => {
    if (multiple) {
      if (!selectedOption?.length) return placeholder
      return `${selectedOption.length} selected`
    }
    return selectedOption?.label || placeholder
  }

  return (
    <div className={cn('w-full', className)} ref={dropdownRef}>
      {label && (
        <label className="block text-sm font-medium text-gray-300 mb-2">
          {label}
        </label>
      )}

      <div className="relative">
        {/* Trigger */}
        <button
          type="button"
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          className={cn(
            'w-full flex items-center justify-between gap-2 bg-dark-700 border rounded-xl px-4 py-2.5 text-left',
            'transition-all duration-200',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            isOpen && 'border-primary ring-1 ring-primary',
            error ? 'border-error' : 'border-white/10'
          )}
        >
          <span className={cn(!selectedOption && 'text-gray-500', 'truncate')}>
            {displayValue()}
          </span>
          <div className="flex items-center gap-1">
            {(value && !multiple) || (multiple && value?.length > 0) ? (
              <button
                onClick={clearSelection}
                className="p-0.5 hover:bg-white/10 rounded transition-colors"
              >
                <X className="w-4 h-4 text-gray-400" />
              </button>
            ) : null}
            <ChevronDown
              className={cn(
                'w-5 h-5 text-gray-400 transition-transform',
                isOpen && 'rotate-180'
              )}
            />
          </div>
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className="absolute z-50 w-full mt-2 bg-dark-700 border border-white/10 rounded-xl shadow-xl overflow-hidden animate-fade-in">
            {/* Search */}
            {searchable && (
              <div className="p-2 border-b border-white/10">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-dark-600 border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-primary"
                    autoFocus
                  />
                </div>
              </div>
            )}

            {/* Options */}
            <div className="max-h-60 overflow-y-auto">
              {filteredOptions.length === 0 ? (
                <div className="px-4 py-3 text-sm text-gray-400 text-center">
                  No options found
                </div>
              ) : (
                filteredOptions.map((option) => {
                  const isSelected = multiple
                    ? value?.includes(option.value)
                    : value === option.value

                  return (
                    <button
                      key={option.value}
                      onClick={() => handleSelect(option.value)}
                      className={cn(
                        'w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors',
                        isSelected
                          ? 'bg-primary/20 text-primary'
                          : 'text-white hover:bg-white/5'
                      )}
                    >
                      {option.icon && <option.icon className="w-4 h-4" />}
                      <span className="flex-1">{option.label}</span>
                      {isSelected && <Check className="w-4 h-4" />}
                    </button>
                  )
                })
              )}
            </div>
          </div>
        )}
      </div>

      {error && <p className="mt-1.5 text-sm text-error">{error}</p>}
    </div>
  )
}

export default Dropdown
