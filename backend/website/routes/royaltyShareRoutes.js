const express = require('express')
const router = express.Router()

const {
  purchaseShares,
  getSharesByNFT,
  getMyShares,
  completePurchase,
  getMyEarnings,
} = require('../controllers/royaltyShareController')

const { protect } = require('../../middleware/auth')

// Public routes
router.get('/nft/:nftId', getSharesByNFT)

// Protected routes
router.post('/purchase', protect, purchaseShares)
router.post('/purchase/:id/complete', protect, completePurchase)
router.get('/me', protect, getMyShares)
router.get('/earnings', protect, getMyEarnings)

module.exports = router
