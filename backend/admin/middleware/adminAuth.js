const jwt = require('jsonwebtoken')
const { Admin, ADMIN_ROLES } = require('../models/Admin')
const { ApiError } = require('../../middleware/errorHandler')

/**
 * Protect admin routes - verify JWT and check isAdmin flag
 */
const adminProtect = async (req, res, next) => {
  let token

  // Get token from header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1]
  } else if (req.cookies && req.cookies.admin_token) {
    token = req.cookies.admin_token
  }

  if (!token) {
    return next(new ApiError('Not authorized, no token', 401))
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // Must have isAdmin flag
    if (!decoded.isAdmin) {
      return next(new ApiError('Not authorized as admin', 403))
    }

    // Get admin from database
    const admin = await Admin.findById(decoded.id)

    if (!admin) {
      return next(new ApiError('Admin not found', 401))
    }

    if (!admin.isActive) {
      return next(new ApiError('Admin account is deactivated', 403))
    }

    // Attach admin to request
    req.admin = admin
    next()
  } catch (error) {
    return next(new ApiError('Not authorized, token failed', 401))
  }
}

/**
 * Require specific admin role or higher
 * Usage: requireRole('admin') - allows admin and super_admin
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.admin) {
      return next(new ApiError('Not authorized', 401))
    }

    // Super admin can do everything
    if (req.admin.role === ADMIN_ROLES.SUPER_ADMIN) {
      return next()
    }

    // Check if admin's role is in allowed roles
    if (!roles.includes(req.admin.role)) {
      return next(
        new ApiError('You do not have permission to perform this action', 403)
      )
    }

    next()
  }
}

module.exports = { adminProtect, requireRole }
