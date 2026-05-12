const { body, param, query, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')
const { ROUND_STATUS, APPLICATION_STATUS } = require('../models/Grant')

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
 * Validate round ID param
 */
const roundIdParamValidator = [
  param('roundId')
    .isMongoId()
    .withMessage('Invalid round ID'),
  validate,
]

/**
 * Validate ID param (generic)
 */
const idParamValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid ID'),
  validate,
]

/**
 * Validate apply for grant
 */
const applyValidator = [
  body('roundId')
    .notEmpty()
    .withMessage('Round ID is required')
    .isMongoId()
    .withMessage('Invalid round ID'),

  body('title')
    .trim()
    .notEmpty()
    .withMessage('Project title is required')
    .isLength({ max: 200 })
    .withMessage('Title cannot exceed 200 characters'),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Project description is required')
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),

  body('fundingPurpose')
    .trim()
    .notEmpty()
    .withMessage('Funding purpose is required')
    .isLength({ max: 2000 })
    .withMessage('Funding purpose cannot exceed 2000 characters'),

  body('portfolioLinks')
    .optional()
    .isArray()
    .withMessage('Portfolio links must be an array'),

  body('portfolioLinks.*')
    .optional()
    .isURL()
    .withMessage('Invalid portfolio link URL'),

  body('socialLinks')
    .optional()
    .isObject()
    .withMessage('Social links must be an object'),

  body('socialLinks.twitter')
    .optional()
    .trim(),

  body('socialLinks.instagram')
    .optional()
    .trim(),

  body('socialLinks.website')
    .optional()
    .isURL()
    .withMessage('Invalid website URL'),

  validate,
]

/**
 * Validate rounds query params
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
 * Validate applications query params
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

  validate,
]

/**
 * Validate leaderboard query
 */
const leaderboardQueryValidator = [
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),

  validate,
]

module.exports = {
  roundIdParamValidator,
  idParamValidator,
  applyValidator,
  roundsQueryValidator,
  applicationsQueryValidator,
  leaderboardQueryValidator,
  validate,
}
