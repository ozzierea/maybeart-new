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
 * Validate MongoDB ObjectId param
 */
const idParamValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid auction ID'),
  validate,
]

/**
 * Validate ID or slug param (for public GET routes)
 */
const idOrSlugParamValidator = [
  param('id')
    .notEmpty()
    .withMessage('Auction ID or slug is required')
    .isString()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Invalid auction identifier'),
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
 * Validate NFT ID param
 */
const nftIdParamValidator = [
  param('nftId')
    .isMongoId()
    .withMessage('Invalid NFT ID'),
  validate,
]

/**
 * Validate create auction
 */
const createAuctionValidator = [
  body('nftId')
    .notEmpty()
    .withMessage('NFT ID is required')
    .isMongoId()
    .withMessage('Invalid NFT ID'),

  body('startingPrice')
    .notEmpty()
    .withMessage('Starting price is required')
    .isFloat({ min: 0 })
    .withMessage('Starting price must be a positive number'),

  body('reservePrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Reserve price must be a positive number'),

  body('minBidIncrement')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Minimum bid increment must be at least 0.01'),

  body('startTime')
    .notEmpty()
    .withMessage('Start time is required')
    .isISO8601()
    .withMessage('Invalid start time format'),

  body('endTime')
    .notEmpty()
    .withMessage('End time is required')
    .isISO8601()
    .withMessage('Invalid end time format'),

  body('autoExtend')
    .optional()
    .isBoolean()
    .withMessage('Auto extend must be a boolean'),

  body('autoExtendMinutes')
    .optional()
    .isInt({ min: 1, max: 30 })
    .withMessage('Auto extend minutes must be between 1 and 30'),

  validate,
]

/**
 * Validate update auction
 */
const updateAuctionValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid auction ID'),

  body('startingPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Starting price must be a positive number'),

  body('reservePrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Reserve price must be a positive number'),

  body('minBidIncrement')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Minimum bid increment must be at least 0.01'),

  body('startTime')
    .optional()
    .isISO8601()
    .withMessage('Invalid start time format'),

  body('endTime')
    .optional()
    .isISO8601()
    .withMessage('Invalid end time format'),

  body('autoExtend')
    .optional()
    .isBoolean()
    .withMessage('Auto extend must be a boolean'),

  body('autoExtendMinutes')
    .optional()
    .isInt({ min: 1, max: 30 })
    .withMessage('Auto extend minutes must be between 1 and 30'),

  validate,
]

/**
 * Validate cancel auction
 */
const cancelAuctionValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid auction ID'),

  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Cancel reason cannot exceed 500 characters'),

  validate,
]

/**
 * Validate query params for listing auctions
 */
const listAuctionsQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),

  query('status')
    .optional()
    .isIn(Object.values(AUCTION_STATUS))
    .withMessage('Invalid auction status'),

  query('sortBy')
    .optional()
    .isIn(['createdAt', 'endTime', 'startTime', 'currentBid', 'startingPrice'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),

  validate,
]

/**
 * Validate ending soon query
 */
const endingSoonQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),

  query('hours')
    .optional()
    .isInt({ min: 1, max: 168 })
    .withMessage('Hours must be between 1 and 168 (1 week)'),

  validate,
]

module.exports = {
  idParamValidator,
  idOrSlugParamValidator,
  userIdParamValidator,
  nftIdParamValidator,
  createAuctionValidator,
  updateAuctionValidator,
  cancelAuctionValidator,
  listAuctionsQueryValidator,
  endingSoonQueryValidator,
  validate,
}
