const { body, param, validationResult } = require('express-validator')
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



router.get('/test-login', (req, res) => {
  const jwt = require('jsonwebtoken');

  const token = jwt.sign(
    { id: 'test-user-id', role: 'user' },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );

  res.json({ token });
});
/**
 * Validate wallet login
 */
const walletLoginValidator = [
  body('walletAddress')
    .trim()
    .notEmpty()
    .withMessage('Wallet address is required')
    .isLength({ min: 32, max: 44 })
    .withMessage('Invalid Solana wallet address format'),
  validate,
]

/**
 * Validate wallet address param
 */
const walletParamValidator = [
  param('walletAddress')
    .trim()
    .notEmpty()
    .withMessage('Wallet address is required')
    .isLength({ min: 32, max: 44 })
    .withMessage('Invalid Solana wallet address format'),
  validate,
]

module.exports = {
  walletLoginValidator,
  walletParamValidator,
  validate,
}
