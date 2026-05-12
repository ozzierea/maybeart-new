const { body, param, query, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')
const { AUCTION_STATUS } = require('../../utils/constants')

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
 * Validate auction ID param
 */
const idParamValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid auction ID'),
  validate,
]

/**
 * Validate auctions query params
 */
const auctionsQueryValidator = [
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
    .isIn(Object.values(AUCTION_STATUS))
    .withMessage('Invalid auction status'),

  query('sortBy')
    .optional()
    .isIn(['createdAt', 'endTime', 'currentBid', 'bidCount'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),

  validate,
]

/**
 * Validate cancel with reason
 */
const cancelValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid auction ID'),

  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Reason cannot exceed 500 characters'),

  validate,
]

module.exports = {
  idParamValidator,
  auctionsQueryValidator,
  cancelValidator,
  validate,
}
