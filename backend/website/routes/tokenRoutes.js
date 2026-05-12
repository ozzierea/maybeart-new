const express = require('express')
const router = express.Router()

const {
  getTokenPrice,
  calculatePurchase,
  initiatePurchase,
  completePurchase,
  getMyBalance,
  getMyPurchaseHistory,
  getPurchaseById,
  cancelPurchase,
  getTokenStats,
  sendPurchaseReward,
  getChainTokenBalance,
  getRewardConfig,
} = require('../controllers/tokenController')

const { protect } = require('../../middleware/auth')

const {
  purchaseIdParamValidator,
  calculateValidator,
  purchaseValidator,
  completePurchaseValidator,
  historyQueryValidator,
} = require('../validators/tokenValidator')

// Public routes
router.get('/price', getTokenPrice)
router.get('/stats', getTokenStats)
router.post('/calculate', calculateValidator, calculatePurchase)
router.get('/reward-config', getRewardConfig)
router.get('/chain-balance/:walletAddress', getChainTokenBalance)

// Protected routes
router.get('/balance', protect, getMyBalance)
router.get('/history', protect, historyQueryValidator, getMyPurchaseHistory)
router.post('/purchase', protect, purchaseValidator, initiatePurchase)
router.get('/purchase/:id', protect, purchaseIdParamValidator, getPurchaseById)
router.post('/purchase/:id/complete', protect, completePurchaseValidator, completePurchase)
router.post('/purchase/:id/cancel', protect, purchaseIdParamValidator, cancelPurchase)

// Token reward routes (send $MAYBEART tokens after NFT purchase)
router.post('/reward/purchase', protect, sendPurchaseReward)

module.exports = router
