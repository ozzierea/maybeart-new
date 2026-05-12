const jwt = require('jsonwebtoken')
const { ApiError } = require('./errorHandler')

// Lazy-load User model to avoid circular dependencies
let User = null
const getUser = () => {
  if (!User) {
    try { User = require('../website/models/User') } catch (e) { /* model not loaded yet */ }
  }
  return User
}

/**
 * Protect routes - require authentication
 */
const protect = async (req, res, next) => {
  let token

  // Check for token in Authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1]
  }
  // Check for token in cookies
  else if (req.cookies && req.cookies.token) {
    token = req.cookies.token
  }

  if (!token) {
    return next(new ApiError('Not authorized, no token provided', 401))
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // Check if user is banned or deleted in DB
    const UserModel = getUser()
    if (UserModel && decoded.id) {
      const user = await UserModel.findById(decoded.id).select('isBanned isActive banReason')
      if (user && user.isBanned) {
        return res.status(403).json({
          success: false,
          banned: true,
          message: 'You are banned',
          reason: user.banReason || 'Banned by admin',
        })
      }
      if (user && !user.isActive) {
        return res.status(403).json({
          success: false,
          banned: true,
          message: 'Your account has been deactivated',
        })
      }
    }

    req.user = decoded

    next()
  } catch (error) {
    return next(new ApiError('Not authorized, invalid token', 401))
  }
}

/**
 * Authorize specific roles
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError('Not authorized', 401))
    }

    if (!roles.includes(req.user.role)) {
      return next(new ApiError('Not authorized for this action', 403))
    }

    next()
  }
}

/**
 * Generate JWT token
 */
const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  })
}

/**
 * Set token in cookie
 */
const sendTokenResponse = (res, token, user, statusCode = 200) => {
  const cookieOptions = {
    expires: new Date(
      Date.now() + parseInt(process.env.JWT_COOKIE_EXPIRE) * 24 * 60 * 60 * 1000
    ),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  }

  res.status(statusCode).cookie('token', token, cookieOptions).json({
    success: true,
    token,
    data: user,
  })
}

module.exports = { protect, authorize, generateToken, sendTokenResponse }
