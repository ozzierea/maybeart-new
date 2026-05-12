import { format, formatDistanceToNow, parseISO } from 'date-fns'

// SOL formatting
export const formatSOL = (amount) => {
  return `${Number(amount).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  })} SOL`
}

// Currency formatting
export const formatCurrency = (amount, currency = 'USD') => {
  // Handle SOL as a special case (not a valid ISO 4217 currency)
  if (currency === 'SOL') {
    return formatSOL(amount)
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

// Number formatting
export const formatNumber = (num) => {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M'
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K'
  }
  return num.toLocaleString()
}

// Percentage formatting
export const formatPercentage = (value, decimals = 1) => {
  return `${Number(value).toFixed(decimals)}%`
}

// Date formatting
export const formatDate = (date, formatStr = 'MMM d, yyyy') => {
  if (!date) return '-'
  const dateObj = typeof date === 'string' ? parseISO(date) : date
  return format(dateObj, formatStr)
}

export const formatDateTime = (date) => {
  return formatDate(date, 'MMM d, yyyy h:mm a')
}

export const formatRelativeTime = (date) => {
  if (!date) return '-'
  const dateObj = typeof date === 'string' ? parseISO(date) : date
  return formatDistanceToNow(dateObj, { addSuffix: true })
}

// Address formatting (wallet addresses)
export const formatAddress = (address, startChars = 4, endChars = 4) => {
  if (!address) return '-'
  if (address.length <= startChars + endChars) return address
  return `${address.slice(0, startChars)}...${address.slice(-endChars)}`
}

// File size formatting
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}
