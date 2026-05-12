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
 * Validate announcement ID param
 */
const announcementIdValidator = [
  param('announcementId')
    .isMongoId()
    .withMessage('Invalid announcement ID'),
  validate,
]

/**
 * Validate fee update
 */
const feesValidator = [
  body('sellerPercent')
    .notEmpty()
    .withMessage('Seller percent is required')
    .isFloat({ min: 0, max: 100 })
    .withMessage('Must be between 0 and 100'),

  body('grantsPercent')
    .notEmpty()
    .withMessage('Grants percent is required')
    .isFloat({ min: 0, max: 100 })
    .withMessage('Must be between 0 and 100'),

  body('operationsPercent')
    .notEmpty()
    .withMessage('Operations percent is required')
    .isFloat({ min: 0, max: 100 })
    .withMessage('Must be between 0 and 100'),

  body('treasuryPercent')
    .notEmpty()
    .withMessage('Treasury percent is required')
    .isFloat({ min: 0, max: 100 })
    .withMessage('Must be between 0 and 100'),

  validate,
]

/**
 * Validate token settings
 */
const tokenSettingsValidator = [
  body('pricePerToken')
    .optional()
    .isFloat({ min: 0.001 })
    .withMessage('Price must be positive'),

  body('minPurchase')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Min purchase must be at least 1'),

  body('maxPurchase')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Max purchase must be at least 1'),

  validate,
]

/**
 * Validate staking settings
 */
const stakingSettingsValidator = [
  body('minStake')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Min stake must be at least 1'),

  body('votesThreshold')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Votes threshold must be at least 1'),

  validate,
]

/**
 * Validate platform info
 */
const platformInfoValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Name cannot exceed 100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),

  body('maintenanceMode')
    .optional()
    .isBoolean()
    .withMessage('Maintenance mode must be boolean'),

  body('maintenanceMessage')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Message cannot exceed 500 characters'),

  validate,
]

/**
 * Validate wallet addresses
 */
const walletsValidator = [
  body('grants')
    .optional()
    .trim(),

  body('operations')
    .optional()
    .trim(),

  body('treasury')
    .optional()
    .trim(),

  validate,
]

/**
 * Validate add announcement
 */
const announcementValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 200 })
    .withMessage('Title cannot exceed 200 characters'),

  body('message')
    .trim()
    .notEmpty()
    .withMessage('Message is required')
    .isLength({ max: 2000 })
    .withMessage('Message cannot exceed 2000 characters'),

  body('type')
    .optional()
    .isIn(['info', 'warning', 'success', 'error'])
    .withMessage('Type must be info, warning, success, or error'),

  body('expiresAt')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format'),

  validate,
]

module.exports = {
  announcementIdValidator,
  feesValidator,
  tokenSettingsValidator,
  stakingSettingsValidator,
  platformInfoValidator,
  walletsValidator,
  announcementValidator,
  validate,
}
