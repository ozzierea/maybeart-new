const { body, param, query, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')
const { ORDER_STATUS } = require('../models/Order')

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
    .withMessage('Invalid order ID'),
  validate,
]

/**
 * Validate order number param
 */
const orderNumberParamValidator = [
  param('orderNumber')
    .trim()
    .notEmpty()
    .withMessage('Order number is required'),
  validate,
]

/**
 * Validate create order
 */
const createOrderValidator = [
  body('nftId')
    .notEmpty()
    .withMessage('NFT ID is required')
    .isMongoId()
    .withMessage('Invalid NFT ID'),

  body('shippingAddress.fullName')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ max: 100 })
    .withMessage('Full name cannot exceed 100 characters'),

  body('shippingAddress.addressLine1')
    .trim()
    .notEmpty()
    .withMessage('Address line 1 is required')
    .isLength({ max: 200 })
    .withMessage('Address line 1 cannot exceed 200 characters'),

  body('shippingAddress.addressLine2')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Address line 2 cannot exceed 200 characters'),

  body('shippingAddress.city')
    .trim()
    .notEmpty()
    .withMessage('City is required')
    .isLength({ max: 100 })
    .withMessage('City cannot exceed 100 characters'),

  body('shippingAddress.state')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('State cannot exceed 100 characters'),

  body('shippingAddress.postalCode')
    .trim()
    .notEmpty()
    .withMessage('Postal code is required')
    .isLength({ max: 20 })
    .withMessage('Postal code cannot exceed 20 characters'),

  body('shippingAddress.country')
    .trim()
    .notEmpty()
    .withMessage('Country is required')
    .isLength({ max: 100 })
    .withMessage('Country cannot exceed 100 characters'),

  body('shippingAddress.phone')
    .optional()
    .trim()
    .isLength({ max: 30 })
    .withMessage('Phone cannot exceed 30 characters'),

  body('buyerNotes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),

  body('paymentMethod')
    .optional()
    .isIn(['crypto', 'card'])
    .withMessage('Payment method must be crypto or card'),

  validate,
]

/**
 * Validate update shipping
 */
const updateShippingValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid order ID'),

  body('carrier')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Carrier cannot exceed 100 characters'),

  body('trackingNumber')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Tracking number cannot exceed 100 characters'),

  body('trackingUrl')
    .optional()
    .trim()
    .matches(/^https?:\/\/.+/)
    .withMessage('Tracking URL must start with http:// or https://'),

  body('estimatedDelivery')
    .optional()
    .custom((value) => {
      const date = new Date(value)
      if (isNaN(date.getTime())) throw new Error('Invalid date format')
      return true
    }),

  body('sellerNotes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),

  validate,
]

/**
 * Validate cancel order
 */
const cancelOrderValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid order ID'),

  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Reason cannot exceed 500 characters'),

  validate,
]

/**
 * Validate open dispute
 */
const openDisputeValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid order ID'),

  body('reason')
    .trim()
    .notEmpty()
    .withMessage('Reason is required')
    .isLength({ max: 2000 })
    .withMessage('Reason cannot exceed 2000 characters'),

  validate,
]

/**
 * Validate add evidence
 */
const addEvidenceValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid order ID'),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),

  body('fileUrl')
    .optional()
    .trim()
    .isURL()
    .withMessage('Invalid file URL'),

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
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),

  query('status')
    .optional()
    .isIn(Object.values(ORDER_STATUS))
    .withMessage('Invalid order status'),

  validate,
]

/**
 * Validate claim NFT
 */
const claimNFTValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid order ID'),

  body('mintAddress')
    .trim()
    .notEmpty()
    .withMessage('Mint address is required')
    .isLength({ min: 32, max: 100 })
    .withMessage('Invalid mint address'),

  body('signature')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Signature too long'),

  body('metadataUri')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Metadata URI too long'),

  body('imageUri')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Image URI too long'),

  validate,
]

module.exports = {
  idParamValidator,
  orderNumberParamValidator,
  createOrderValidator,
  updateShippingValidator,
  cancelOrderValidator,
  openDisputeValidator,
  addEvidenceValidator,
  ordersQueryValidator,
  claimNFTValidator,
  validate,
}
