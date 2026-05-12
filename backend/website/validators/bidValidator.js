const { body, param, query, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')
const { BID_STATUS } = require('../models/Bid')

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
const auctionIdParamValidator = [
  param('auctionId')
    .isMongoId()
    .withMessage('Invalid auction ID'),
  validate,
]

/**
 * Validate user ID param
 */
const userIdParamValidator = [
  param('userId')
    .isMongoId()
    .withMessage('Invalid user ID'),
  validate,
]

/**
 * Validate place bid
 */
const placeBidValidator = [
  body('auctionId')
    .notEmpty()
    .withMessage('Auction ID is required')
    .isMongoId()
    .withMessage('Invalid auction ID'),

  body('amount')
    .notEmpty()
    .withMessage('Bid amount is required')
    .isFloat({ min: 0.01 })
    .withMessage('Bid amount must be greater than 0'),

  validate,
]

/**
 * Validate query params for listing bids
 */
const listBidsQueryValidator = [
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
    .isIn(Object.values(BID_STATUS))
    .withMessage('Invalid bid status'),

  validate,
]

module.exports = {
  auctionIdParamValidator,
  userIdParamValidator,
  placeBidValidator,
  listBidsQueryValidator,
  validate,
}
