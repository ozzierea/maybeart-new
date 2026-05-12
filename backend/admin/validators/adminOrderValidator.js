const { body, param, query, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')
const { ORDER_STATUS, DISPUTE_STATUS } = require('../../website/models/Order')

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
 * Validate orders query params
 */
const ordersQueryValidator = [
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
    .isIn(Object.values(ORDER_STATUS))
    .withMessage('Invalid order status'),

  query('sortBy')
    .optional()
    .isIn(['createdAt', 'price', 'status'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),

  validate,
]

/**
 * Validate update order status
 */
const updateStatusValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid order ID'),

  body('status')
    .trim()
    .notEmpty()
    .withMessage('Status is required')
    .isIn(Object.values(ORDER_STATUS))
    .withMessage('Invalid order status'),

  body('adminNotes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),

  validate,
]

/**
 * Validate disputes query params
 */
const disputesQueryValidator = [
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
    .isIn(Object.values(DISPUTE_STATUS))
    .withMessage('Invalid dispute status'),

  validate,
]

/**
 * Validate resolve dispute
 */
const resolveDisputeValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid dispute ID'),

  body('resolution')
    .trim()
    .notEmpty()
    .withMessage('Resolution is required')
    .isLength({ max: 2000 })
    .withMessage('Resolution cannot exceed 2000 characters'),

  body('action')
    .optional()
    .isIn(['favor_buyer', 'favor_seller', 'partial'])
    .withMessage('Action must be favor_buyer, favor_seller, or partial'),

  body('refundBuyer')
    .optional()
    .isBoolean()
    .withMessage('refundBuyer must be true or false'),

  body('buyerAmount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Buyer amount must be a positive number'),

  body('sellerAmount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Seller amount must be a positive number'),

  validate,
]

/**
 * Validate listings query params
 */
const listingsQueryValidator = [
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
    .isIn(['active', 'sold', 'cancelled', 'expired'])
    .withMessage('Invalid listing status'),

  query('sortBy')
    .optional()
    .isIn(['createdAt', 'price', 'status'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),

  validate,
]

module.exports = {
  idParamValidator,
  ordersQueryValidator,
  updateStatusValidator,
  disputesQueryValidator,
  resolveDisputeValidator,
  listingsQueryValidator,
  validate,
}
