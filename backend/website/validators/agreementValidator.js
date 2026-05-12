const { body, param, query, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')
const { COPYRIGHT_TRANSFER } = require('../../utils/constants')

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
 * Validate seller agreement signing
 */
const signSellerValidator = [
  body('nftId')
    .notEmpty()
    .withMessage('NFT ID is required')
    .isMongoId()
    .withMessage('Invalid NFT ID'),

  body('copyrightTransfer')
    .notEmpty()
    .withMessage('Copyright transfer type is required')
    .isIn(Object.values(COPYRIGHT_TRANSFER))
    .withMessage('Copyright transfer must be either license_only or full_copyright'),

  body('signerName')
    .trim()
    .notEmpty()
    .withMessage('Signer name is required')
    .isLength({ max: 100 })
    .withMessage('Signer name cannot exceed 100 characters'),

  body('signatureWallet')
    .trim()
    .notEmpty()
    .withMessage('Signature wallet is required'),

  validate,
]

/**
 * Validate buyer agreement signing
 */
const signBuyerValidator = [
  body('nftId')
    .notEmpty()
    .withMessage('NFT ID is required')
    .isMongoId()
    .withMessage('Invalid NFT ID'),

  body('signerName')
    .trim()
    .notEmpty()
    .withMessage('Signer name is required')
    .isLength({ max: 100 })
    .withMessage('Signer name cannot exceed 100 characters'),

  body('signatureWallet')
    .trim()
    .notEmpty()
    .withMessage('Signature wallet is required'),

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
 * Validate bidder auction agreement signing
 */
const signBidderValidator = [
  body('nftId')
    .notEmpty()
    .withMessage('NFT ID is required')
    .isMongoId()
    .withMessage('Invalid NFT ID'),

  body('signerName')
    .trim()
    .notEmpty()
    .withMessage('Signer name is required')
    .isLength({ max: 100 })
    .withMessage('Signer name cannot exceed 100 characters'),

  body('signatureWallet')
    .trim()
    .notEmpty()
    .withMessage('Signature wallet is required'),

  validate,
]

/**
 * Validate token purchase agreement signing
 */
const signTokenPurchaseValidator = [
  body('signerName')
    .trim()
    .notEmpty()
    .withMessage('Signer name is required')
    .isLength({ max: 100 })
    .withMessage('Signer name cannot exceed 100 characters'),

  body('signatureWallet')
    .trim()
    .notEmpty()
    .withMessage('Signature wallet is required'),

  body('tokenAmount')
    .optional()
    .isNumeric()
    .withMessage('Token amount must be a number'),

  validate,
]

module.exports = {
  signSellerValidator,
  signBuyerValidator,
  signBidderValidator,
  signTokenPurchaseValidator,
  nftIdParamValidator,
}
