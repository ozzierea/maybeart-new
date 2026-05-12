const { body, param, validationResult } = require('express-validator')
const { ApiError } = require('../../middleware/errorHandler')
const { ADMIN_ROLES } = require('../models/Admin')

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
 * Validate admin ID param
 */
const idParamValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid admin ID'),
  validate,
]

/**
 * Validate admin login
 */
const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required'),

  validate,
]

/**
 * Validate super admin setup
 */
const setupValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ max: 50 })
    .withMessage('Name cannot exceed 50 characters'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),

  validate,
]

/**
 * Validate create admin
 */
const createAdminValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ max: 50 })
    .withMessage('Name cannot exceed 50 characters'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),

  body('role')
    .optional()
    .isIn(Object.values(ADMIN_ROLES))
    .withMessage('Invalid admin role'),

  validate,
]

/**
 * Validate update profile
 */
const updateProfileValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Name cannot exceed 50 characters'),

  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),

  validate,
]

/**
 * Validate change password
 */
const changePasswordValidator = [
  body('newPassword')
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters'),

  validate,
]

module.exports = {
  idParamValidator,
  loginValidator,
  setupValidator,
  createAdminValidator,
  updateProfileValidator,
  changePasswordValidator,
  validate,
}
