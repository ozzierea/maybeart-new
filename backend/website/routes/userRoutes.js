const express = require('express')
const router = express.Router()

const {
  getMyProfile,
  getProfile,
  getProfileByWallet,
  getAllUsers,
  updateProfile,
  uploadAvatar,
  deleteAvatar,
  updateRole,
  deactivateAccount,
} = require('../controllers/userController')

const { protect } = require('../../middleware/auth')
const { uploadAvatar: uploadAvatarMiddleware } = require('../../middleware/upload')

const {
  idParamValidator,
  walletParamValidator,
  updateProfileValidator,
  updateRoleValidator,
} = require('../validators/userValidator')

// Protected route for current user profile (must be before /:id to avoid conflict)
router.get('/profile', protect, getMyProfile)

// Public routes (specific patterns before catch-all /:id)
router.get('/', getAllUsers)  // Supports ?role=artist query param
router.get('/wallet/:walletAddress', walletParamValidator, getProfileByWallet)
router.get('/:id', idParamValidator, getProfile)

// Protected routes
router.put('/profile', protect, updateProfileValidator, updateProfile)
router.post('/avatar', protect, uploadAvatarMiddleware, uploadAvatar)
router.delete('/avatar', protect, deleteAvatar)
router.put('/role', protect, updateRoleValidator, updateRole)
router.delete('/account', protect, deactivateAccount)

module.exports = router
