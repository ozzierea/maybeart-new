const { body, param, query, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')
const { NFT_CATEGORIES, NFT_TYPES, LISTING_TYPES } = require('../../utils/constants')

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
    .withMessage('Invalid NFT ID'),
  validate,
]

/**
 * Validate ID or slug param (for public GET routes)
 */
const idOrSlugParamValidator = [
  param('id')
    .notEmpty()
    .withMessage('NFT ID or slug is required')
    .isString()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Invalid NFT identifier'),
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
 * Validate create NFT
 */
const createNFTValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 100 })
    .withMessage('Title cannot exceed 100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters'),

  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required')
    .isIn(NFT_CATEGORIES)
    .withMessage('Invalid category'),

  body('type')
    .optional()
    .trim()
    .isIn(NFT_TYPES)
    .withMessage('Type must be either digital or physical'),

  body('price')
    .notEmpty()
    .withMessage('Price is required')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),

  body('listingType')
    .optional()
    .trim()
    .isIn(LISTING_TYPES)
    .withMessage('Listing type must be either fixed or auction'),

  body('tags')
    .optional(),

  body('royaltyPercent')
    .optional()
    .isInt({ min: 0, max: 15 })
    .withMessage('Royalty must be between 0 and 15 percent'),

  // Physical details validation
  body('width')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Width must be a positive number'),

  body('height')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Height must be a positive number'),

  body('depth')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Depth must be a positive number'),

  body('dimensionUnit')
    .optional()
    .isIn(['cm', 'inch'])
    .withMessage('Dimension unit must be cm or inch'),

  body('weightValue')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Weight must be a positive number'),

  body('weightUnit')
    .optional()
    .isIn(['kg', 'lb'])
    .withMessage('Weight unit must be kg or lb'),

  body('medium')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Medium cannot exceed 100 characters'),

  body('yearCreated')
    .optional()
    .isInt({ min: 1000, max: new Date().getFullYear() })
    .withMessage('Invalid year'),

  body('shipsFrom')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Ships from cannot exceed 100 characters'),

  body('shippingInfo')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Shipping info cannot exceed 500 characters'),

  validate,
]

/**
 * Validate update NFT
 */
const updateNFTValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid NFT ID'),

  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Title cannot be empty')
    .isLength({ max: 100 })
    .withMessage('Title cannot exceed 100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters'),

  body('category')
    .optional()
    .trim()
    .isIn(NFT_CATEGORIES)
    .withMessage('Invalid category'),

  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),

  body('listingType')
    .optional()
    .trim()
    .isIn(LISTING_TYPES)
    .withMessage('Listing type must be either fixed or auction'),

  body('tags')
    .optional(),

  body('royaltyPercent')
    .optional()
    .isInt({ min: 0, max: 15 })
    .withMessage('Royalty must be between 0 and 15 percent'),

  // Physical details validation
  body('width')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Width must be a positive number'),

  body('height')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Height must be a positive number'),

  body('depth')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Depth must be a positive number'),

  body('dimensionUnit')
    .optional()
    .isIn(['cm', 'inch'])
    .withMessage('Dimension unit must be cm or inch'),

  body('weightValue')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Weight must be a positive number'),

  body('weightUnit')
    .optional()
    .isIn(['kg', 'lb'])
    .withMessage('Weight unit must be kg or lb'),

  body('medium')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Medium cannot exceed 100 characters'),

  body('yearCreated')
    .optional()
    .isInt({ min: 1000, max: new Date().getFullYear() })
    .withMessage('Invalid year'),

  body('shipsFrom')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Ships from cannot exceed 100 characters'),

  body('shippingInfo')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Shipping info cannot exceed 500 characters'),

  validate,
]

/**
 * Validate query params for listing NFTs
 */
const listNFTsQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),

  query('category')
    .optional()
    .isIn(NFT_CATEGORIES)
    .withMessage('Invalid category'),

  query('type')
    .optional()
    .isIn(NFT_TYPES)
    .withMessage('Invalid type'),

  query('listingType')
    .optional()
    .isIn(LISTING_TYPES)
    .withMessage('Invalid listing type'),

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
    .isIn(['createdAt', 'price', 'stats.views', 'stats.likes'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),

  validate,
]

module.exports = {
  idParamValidator,
  idOrSlugParamValidator,
  userIdParamValidator,
  createNFTValidator,
  updateNFTValidator,
  listNFTsQueryValidator,
  validate,
}
