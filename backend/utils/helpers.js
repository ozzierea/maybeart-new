const path = require('path')
const fs = require('fs')

/**
 * Create a success response
 */
const successResponse = (res, data = null, message = 'Success', statusCode = 200) => {
  const response = {
    success: true,
    message,
  }

  if (data !== null) {
    response.data = data
  }

  return res.status(statusCode).json(response)
}

/**
 * Create a paginated response
 */
const paginatedResponse = (res, data, pagination, message = 'Success') => {
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination,
  })
}

/**
 * Calculate pagination values
 */
const getPagination = (page = 1, limit = 10, total) => {
  const currentPage = parseInt(page) || 1
  const perPage = parseInt(limit) || 10
  const totalPages = Math.ceil(total / perPage)
  const skip = (currentPage - 1) * perPage

  return {
    currentPage,
    perPage,
    total,
    totalPages,
    skip,
    hasNextPage: currentPage < totalPages,
    hasPrevPage: currentPage > 1,
  }
}

/**
 * Delete a file from the uploads folder
 */
const deleteFile = (filePath) => {
  if (!filePath) return

  const fullPath = path.join(__dirname, '..', filePath)

  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath)
  }
}

/**
 * Ensure upload directory exists
 */
const ensureDir = (dirPath) => {
  const fullPath = path.join(__dirname, '..', 'uploads', dirPath)

  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true })
  }

  return fullPath
}

/**
 * Generate a unique filename
 */
const generateFilename = (originalName) => {
  const ext = path.extname(originalName)
  const timestamp = Date.now()
  const random = Math.round(Math.random() * 1e6)
  return `${timestamp}-${random}${ext}`
}

module.exports = {
  successResponse,
  paginatedResponse,
  getPagination,
  deleteFile,
  ensureDir,
  generateFilename,
}
