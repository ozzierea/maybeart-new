const { query, validationResult } = require('express-validator')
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
 * Validate chart data query
 */
const chartQueryValidator = [
  query('period')
    .optional()
    .isInt({ min: 7, max: 365 })
    .withMessage('Period must be between 7 and 365 days'),

  validate,
]

module.exports = {
  chartQueryValidator,
  validate,
}
