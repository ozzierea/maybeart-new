const express = require('express')
const router = express.Router()

const {
  walletLogin,
  getMe,
  logout,
  checkWallet,
} = require('../controllers/authController')

const { protect } = require('../../middleware/auth')

const {
  walletLoginValidator,
  walletParamValidator,
} = require('../validators/authValidator')

// Public routes
router.post('/wallet', walletLoginValidator, walletLogin)
router.get('/check/:walletAddress', walletParamValidator, checkWallet)
router.get('/test-login', (req, res) => {
  const jwt = require('jsonwebtoken');

  const token = jwt.sign(
    { id: 'test-user-id', role: 'user' },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );

  res.json({ token });
});
// Protected routes
router.get('/me', protect, getMe)
router.post('/logout', protect, logout)

module.exports = router
