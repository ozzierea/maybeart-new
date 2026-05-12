const { body, param, query, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')
const { PURCHASE_STATUS } = require('../../website/models/TokenPurchase')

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
 * Validate ID param
 */
const idParamValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid ID'),
  validate,
]

/**
 * Validate purchases query
 */
const purchasesQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),

  query('status')
    .optional()
    .isIn(Object.values(PURCHASE_STATUS))
    .withMessage('Invalid purchase status'),

  query('sortBy')
    .optional()
    .isIn(['createdAt', 'amount', 'totalCost', 'status'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),

  validate,
]

/**
 * Validate update purchase status
 */
const updatePurchaseStatusValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid purchase ID'),

  body('status')
    .trim()
    .notEmpty()
    .withMessage('Status is required')
    .isIn(Object.values(PURCHASE_STATUS))
    .withMessage('Invalid purchase status'),

  body('adminNotes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),

  validate,
]

/**
 * Validate staking query
 */
const stakingQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),

  query('sortBy')
    .optional()
    .isIn(['stakedAmount', 'createdAt', 'lastStakeDate'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),

  validate,
]

module.exports = {
  idParamValidator,
  purchasesQueryValidator,
  updatePurchaseStatusValidator,
  stakingQueryValidator,
  validate,
}
