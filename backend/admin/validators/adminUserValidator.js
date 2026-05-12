const { body, param, query, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')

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
 * Validate user ID param
 */
const idParamValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid user ID'),
  validate,
]

/**
 * Validate users query params
 */
const usersQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),

  query('role')
    .optional()
    .isIn(['user', 'artist'])
    .withMessage('Role must be user or artist'),

  query('sortBy')
    .optional()
    .isIn(['createdAt', 'displayName', 'email', 'role'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),

  validate,
]

/**
 * Validate ban reason
 */
const banValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid user ID'),

  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Reason cannot exceed 500 characters'),

  validate,
]

/**
 * Validate role change
 */
const changeRoleValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid user ID'),

  body('role')
    .trim()
    .notEmpty()
    .withMessage('Role is required')
    .isIn(['user', 'artist'])
    .withMessage('Role must be user or artist'),

  validate,
]

module.exports = {
  idParamValidator,
  usersQueryValidator,
  banValidator,
  changeRoleValidator,
  validate,
}
