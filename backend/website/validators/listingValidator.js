const { body, param, query, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')
const { LISTING_STATUS } = require('../models/Listing')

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
    .withMessage('Invalid listing ID'),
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
 * Validate create listing
 */
const createListingValidator = [
  body('nftId')
    .notEmpty()
    .withMessage('NFT ID is required')
    .isMongoId()
    .withMessage('Invalid NFT ID'),

  body('price')
    .notEmpty()
    .withMessage('Price is required')
    .isFloat({ min: 0.01 })
    .withMessage('Price must be greater than 0'),

  body('expiresAt')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format'),

  validate,
]

/**
 * Validate update listing
 */
const updateListingValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid listing ID'),

  body('price')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Price must be greater than 0'),

  body('expiresAt')
    .optional(),

  validate,
]

/**
 * Validate buy from listing
 */
const buyListingValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid listing ID'),

  body('transactionHash')
    .optional()
    .trim(),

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
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),

  query('minPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Min price must be a positive number'),

  query('maxPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Max price must be a positive number'),

  query('sortBy')
    .optional()
    .isIn(['createdAt', 'price'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),

  query('status')
    .optional()
    .isIn(Object.values(LISTING_STATUS))
    .withMessage('Invalid listing status'),

  validate,
]

module.exports = {
  idParamValidator,
  nftIdParamValidator,
  createListingValidator,
  updateListingValidator,
  buyListingValidator,
  listingsQueryValidator,
  validate,
}
