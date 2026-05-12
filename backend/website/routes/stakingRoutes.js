const express = require('express')
const router = express.Router()

const {
  stakeTokens,
  unstakeTokens,
  getMyStakingInfo,
  getMyStakingHistory,
  getStakingStats,
  getUserStakingInfo,
} = require('../controllers/stakingController')

const { protect } = require('../../middleware/auth')

const {
  userIdParamValidator,
  stakeValidator,
  unstakeValidator,
  historyQueryValidator,
} = require('../validators/stakingValidator')

// Public routes
router.get('/stats', getStakingStats)
router.get('/user/:userId', userIdParamValidator, getUserStakingInfo)

// Protected routes
router.post('/stake', protect, stakeValidator, stakeTokens)
router.post('/unstake', protect, unstakeValidator, unstakeTokens)
router.get('/me', protect, getMyStakingInfo)
router.get('/history', protect, historyQueryValidator, getMyStakingHistory)

module.exports = router
