import clsx from 'clsx'

// Class name helper (re-export clsx)
export const cn = (...classes) => clsx(...classes)

// Generate random ID
export const generateId = () => {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}

// Debounce function
export const debounce = (func, wait) => {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

// Deep clone object
export const deepClone = (obj) => {
  return JSON.parse(JSON.stringify(obj))
}

// Check if object is empty
export const isEmpty = (obj) => {
  if (!obj) return true
  if (Array.isArray(obj)) return obj.length === 0
  if (typeof obj === 'object') return Object.keys(obj).length === 0
  return false
}

// Get initials from name
export const getInitials = (name) => {
  if (!name) return '?'
  return name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

// Capitalize first letter
export const capitalize = (str) => {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1)
}

// Slugify string
export const slugify = (str) => {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// Copy to clipboard
export const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch (err) {
    console.error('Failed to copy:', err)
    return false
  }
}

// Download file
export const downloadFile = (content, filename, type = 'text/plain') => {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

// Convert data to CSV
export const toCSV = (data, headers) => {
  const csvHeaders = headers.join(',')
  const csvRows = data.map((row) =>
    headers.map((header) => {
      const value = row[header]
      // Handle values that contain commas or quotes
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`
      }
      return value
    }).join(',')
  )
  return [csvHeaders, ...csvRows].join('\n')
}

// Sleep function for async operations
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Get full image URL from relative path
export const getImageUrl = (path) => {
  if (!path) return ''
  if (path.startsWith('http')) return path
  const baseUrl = (import.meta.env.VITE_API_URL).replace(/\/api\/?$/, '')
  return `${baseUrl}${path.startsWith('/') ? '' : '/'}${path}`
}

// Get status variant for badges
export const getStatusVariant = (status) => {
  const statusMap = {
    // Success states
    active: 'success',
    approved: 'success',
    verified: 'success',
    delivered: 'success',
    completed: 'success',

    // Warning states
    pending: 'warning',
    processing: 'warning',
    'under review': 'warning',
    'in review': 'warning',

    // Error states
    banned: 'error',
    rejected: 'error',
    failed: 'error',
    cancelled: 'error',
    disputed: 'error',

    // Info states
    'in progress': 'info',
    shipped: 'info',
    new: 'info',
    draft: 'info',
  }

  return statusMap[status?.toLowerCase()] || 'gray'
}
