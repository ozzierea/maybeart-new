const { body, param, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')

/**
 * Handle validation errors
 */
const validate = (req, res, next) => {
  const errors = validationResult(req)

  if (!errors.isEmpty()) {
    const messages = errors.array().map((err) => err.msg)
    return next(new ApiError(messages.join(', '), 400))
  }

  next()
}

/**
 * Validate MongoDB ObjectId param
 */
const idParamValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid user ID'),
  validate,
]

/**
 * Validate wallet address param
 */
const walletParamValidator = [
  param('walletAddress')
    .trim()
    .notEmpty()
    .withMessage('Wallet address is required')
    .isLength({ min: 32, max: 44 })
    .withMessage('Invalid Solana wallet address format'),
  validate,
]

/**
 * Validate profile update
 */
const updateProfileValidator = [
  body('displayName')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Display name cannot exceed 50 characters'),

  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),

  body('bio')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Bio cannot exceed 500 characters'),

  body('twitter')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Twitter handle cannot exceed 100 characters'),

  body('instagram')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Instagram handle cannot exceed 100 characters'),

  body('discord')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Discord handle cannot exceed 100 characters'),

  validate,
]

/**
 * Validate role update
 */
const updateRoleValidator = [
  body('role')
    .trim()
    .notEmpty()
    .withMessage('Role is required')
    .isIn(['user', 'artist'])
    .withMessage('Role must be either user or artist'),
  validate,
]

module.exports = {
  idParamValidator,
  walletParamValidator,
  updateProfileValidator,
  updateRoleValidator,
  validate,
}
