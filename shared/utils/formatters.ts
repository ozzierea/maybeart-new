/**
 * MaybeArt Formatting Utilities
 * Shared between Main Site and Admin Panel
 */

import { Currency } from '../constants'

// ============================================
// CURRENCY FORMATTING
// ============================================

/**
 * Format currency with symbol
 */
export function formatCurrency(amount: number, currency: Currency = 'USD'): string {
  if (currency === 'SOL') {
    return `${amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    })} SOL`
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Format large numbers with abbreviation (K, M, B)
 */
export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000_000) {
    return `${(num / 1_000_000_000).toFixed(1)}B`
  }
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1)}M`
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1)}K`
  }
  return num.toString()
}

/**
 * Format percentage
 */
export function formatPercentage(value: number, decimals: number = 1): string {
  return `${value.toFixed(decimals)}%`
}

// ============================================
// DATE FORMATTING
// ============================================

/**
 * Format date with options
 */
export function formatDate(
  date: string | Date,
  options: {
    includeTime?: boolean
    relative?: boolean
    short?: boolean
  } = {}
): string {
  const { includeTime = false, relative = false, short = false } = options
  const d = new Date(date)

  if (relative) {
    return formatRelativeTime(d)
  }

  if (short) {
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })
  }

  const dateOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }

  if (includeTime) {
    dateOptions.hour = '2-digit'
    dateOptions.minute = '2-digit'
  }

  return d.toLocaleDateString('en-US', dateOptions)
}

/**
 * Format relative time (e.g., "2 hours ago")
 */
export function formatRelativeTime(date: string | Date): string {
  const d = new Date(date)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - d.getTime()) / 1000)

  if (diffInSeconds < 60) {
    return 'Just now'
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60)
  if (diffInMinutes < 60) {
    return `${diffInMinutes}m ago`
  }

  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) {
    return `${diffInHours}h ago`
  }

  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 7) {
    return `${diffInDays}d ago`
  }

  if (diffInDays < 30) {
    const weeks = Math.floor(diffInDays / 7)
    return `${weeks}w ago`
  }

  const diffInMonths = Math.floor(diffInDays / 30)
  if (diffInMonths < 12) {
    return `${diffInMonths}mo ago`
  }

  const diffInYears = Math.floor(diffInMonths / 12)
  return `${diffInYears}y ago`
}

/**
 * Format countdown timer
 */
export function formatCountdown(endTime: string | Date): {
  days: number
  hours: number
  minutes: number
  seconds: number
  isEnded: boolean
  formatted: string
} {
  const end = new Date(endTime)
  const now = new Date()
  const diff = end.getTime() - now.getTime()

  if (diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isEnded: true,
      formatted: 'Ended',
    }
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  const seconds = Math.floor((diff % (1000 * 60)) / 1000)

  let formatted = ''
  if (days > 0) {
    formatted = `${days}d ${hours}h ${minutes}m`
  } else if (hours > 0) {
    formatted = `${hours}h ${minutes}m ${seconds}s`
  } else {
    formatted = `${minutes}m ${seconds}s`
  }

  return { days, hours, minutes, seconds, isEnded: false, formatted }
}

// ============================================
// WALLET ADDRESS FORMATTING
// ============================================

/**
 * Truncate wallet address
 */
export function truncateAddress(address: string, chars: number = 4): string {
  if (!address) return ''
  if (address.length <= chars * 2 + 3) return address
  return `${address.slice(0, chars)}...${address.slice(-chars)}`
}

/**
 * Format wallet address for display
 */
export function formatWalletAddress(address: string): string {
  return truncateAddress(address, 4)
}

// ============================================
// TEXT FORMATTING
// ============================================

/**
 * Truncate text with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (!text || text.length <= maxLength) return text
  return `${text.slice(0, maxLength)}...`
}

/**
 * Capitalize first letter
 */
export function capitalize(text: string): string {
  if (!text) return ''
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/**
 * Convert to title case
 */
export function toTitleCase(text: string): string {
  return text
    .toLowerCase()
    .split(' ')
    .map((word) => capitalize(word))
    .join(' ')
}

/**
 * Convert snake_case to Title Case
 */
export function snakeToTitleCase(text: string): string {
  return text
    .split('_')
    .map((word) => capitalize(word))
    .join(' ')
}

// ============================================
// FILE FORMATTING
// ============================================

/**
 * Format file size
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}

// ============================================
// ID FORMATTING
// ============================================

/**
 * Format order number
 */
export function formatOrderNumber(id: string): string {
  return `#${id.toUpperCase()}`
}

/**
 * Generate display ID
 */
export function generateDisplayId(prefix: string, id: string | number): string {
  return `${prefix}-${String(id).padStart(4, '0')}`
}
