const { body, param, query, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')
const { NFT_CATEGORIES, NFT_TYPES } = require('../../utils/constants')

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
 * Validate NFT ID param
 */
const idParamValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid NFT ID'),
  validate,
]

/**
 * Validate NFTs query params
 */
const nftsQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),

  query('category')
    .optional()
    .isIn(NFT_CATEGORIES)
    .withMessage('Invalid category'),

  query('type')
    .optional()
    .isIn(NFT_TYPES)
    .withMessage('Invalid type'),

  query('sortBy')
    .optional()
    .isIn(['createdAt', 'price', 'title', 'stats.views', 'stats.likes'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),

  validate,
]

/**
 * Validate toggle active/deactivate with reason
 */
const toggleActiveValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid NFT ID'),

  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Reason cannot exceed 500 characters'),

  validate,
]

module.exports = {
  idParamValidator,
  nftsQueryValidator,
  toggleActiveValidator,
  validate,
}
