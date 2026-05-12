const { body, param, query, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')
const { STAKE_ACTION } = require('../models/Stake')
const { STAKING } = require('../../utils/constants')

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
const userIdParamValidator = [
  param('userId')
    .isMongoId()
    .withMessage('Invalid user ID'),
  validate,
]

/**
 * Validate stake tokens
 */
const stakeValidator = [
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isInt({ min: STAKING.MIN_STAKE })
    .withMessage(`Minimum stake is ${STAKING.MIN_STAKE} tokens`),

  validate,
]

/**
 * Validate unstake tokens
 */
const unstakeValidator = [
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isInt({ min: 1 })
    .withMessage('Amount must be at least 1'),

  validate,
]

/**
 * Validate history query params
 */
const historyQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),

  query('action')
    .optional()
    .isIn(Object.values(STAKE_ACTION))
    .withMessage('Invalid action type'),

  validate,
]

module.exports = {
  userIdParamValidator,
  stakeValidator,
  unstakeValidator,
  historyQueryValidator,
  validate,
}
