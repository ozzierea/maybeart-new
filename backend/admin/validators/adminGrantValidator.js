const { body, param, query, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')
const { ROUND_STATUS, APPLICATION_STATUS } = require('../../website/models/Grant')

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
 * Validate create round
 */
const createRoundValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 200 })
    .withMessage('Title cannot exceed 200 characters'),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),

  body('fundingAmount')
    .notEmpty()
    .withMessage('Funding amount is required')
    .isFloat({ min: 0 })
    .withMessage('Funding amount must be positive'),

  body('applicationStartDate')
    .notEmpty()
    .withMessage('Application start date is required')
    .isISO8601()
    .withMessage('Invalid date format'),

  body('applicationEndDate')
    .notEmpty()
    .withMessage('Application end date is required')
    .isISO8601()
    .withMessage('Invalid date format'),

  body('votingStartDate')
    .notEmpty()
    .withMessage('Voting start date is required')
    .isISO8601()
    .withMessage('Invalid date format'),

  body('votingEndDate')
    .notEmpty()
    .withMessage('Voting end date is required')
    .isISO8601()
    .withMessage('Invalid date format'),

  validate,
]

/**
 * Validate update round
 */
const updateRoundValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid round ID'),

  body('title')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Title cannot exceed 200 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),

  body('fundingAmount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Funding amount must be positive'),

  body('status')
    .optional()
    .isIn(Object.values(ROUND_STATUS))
    .withMessage('Invalid round status'),

  validate,
]

/**
 * Validate rounds query
 */
const roundsQueryValidator = [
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
    .isIn(Object.values(ROUND_STATUS))
    .withMessage('Invalid round status'),

  validate,
]

/**
 * Validate applications query
 */
const applicationsQueryValidator = [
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
    .isIn(Object.values(APPLICATION_STATUS))
    .withMessage('Invalid application status'),

  query('roundId')
    .optional()
    .isMongoId()
    .withMessage('Invalid round ID'),

  validate,
]

/**
 * Validate application status update
 */
const updateAppStatusValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid application ID'),

  body('status')
    .trim()
    .notEmpty()
    .withMessage('Status is required')
    .isIn([APPLICATION_STATUS.APPROVED, APPLICATION_STATUS.REJECTED])
    .withMessage('Status must be approved or rejected'),

  body('rejectReason')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Reason cannot exceed 1000 characters'),

  validate,
]

module.exports = {
  idParamValidator,
  createRoundValidator,
  updateRoundValidator,
  roundsQueryValidator,
  applicationsQueryValidator,
  updateAppStatusValidator,
  validate,
}
