const { body, param, query, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')
const { PURCHASE_STATUS, PAYMENT_METHOD } = require('../models/TokenPurchase')
const { TOKEN } = require('../../utils/constants')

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
 * Validate purchase ID param
 */
const purchaseIdParamValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid purchase ID'),
  validate,
]

/**
 * Validate calculate purchase
 */
const calculateValidator = [
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isInt({ min: TOKEN.MIN_PURCHASE })
    .withMessage(`Minimum purchase is ${TOKEN.MIN_PURCHASE} tokens`),

  body('paymentMethod')
    .optional()
    .isIn(Object.values(PAYMENT_METHOD))
    .withMessage('Invalid payment method'),

  validate,
]

/**
 * Validate initiate purchase
 */
const purchaseValidator = [
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isInt({ min: TOKEN.MIN_PURCHASE })
    .withMessage(`Minimum purchase is ${TOKEN.MIN_PURCHASE} tokens`),

  body('paymentMethod')
    .notEmpty()
    .withMessage('Payment method is required')
    .isIn(Object.values(PAYMENT_METHOD))
    .withMessage('Invalid payment method'),

  validate,
]

/**
 * Validate complete purchase
 */
const completePurchaseValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid purchase ID'),

  body('transactionHash')
    .optional()
    .trim()
    .isLength({ min: 1 })
    .withMessage('Transaction hash cannot be empty'),

  body('paymentIntentId')
    .optional()
    .trim()
    .isLength({ min: 1 })
    .withMessage('Payment intent ID cannot be empty'),

  validate,
]

/**
 * Validate history query params
 */
const historyQueryValidator = [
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

  validate,
]

module.exports = {
  purchaseIdParamValidator,
  calculateValidator,
  purchaseValidator,
  completePurchaseValidator,
  historyQueryValidator,
  validate,
}
