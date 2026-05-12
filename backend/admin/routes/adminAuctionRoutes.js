const express = require('express')
const router = express.Router()

const {
  getAllAuctions,
  getAuctionById,
  cancelAuction,
  forceEndAuction,
  getAuctionStats,
} = require('../controllers/adminAuctionController')

const { adminProtect } = require('../middleware/adminAuth')

const {
  idParamValidator,
  auctionsQueryValidator,
  cancelValidator,
} = require('../validators/adminAuctionValidator')

// All routes require admin auth
router.use(adminProtect)

// Stats (before /:id)
router.get('/stats/overview', getAuctionStats)

// List & details
router.get('/', auctionsQueryValidator, getAllAuctions)
router.get('/:id', idParamValidator, getAuctionById)

// Actions
router.patch('/:id/cancel', cancelValidator, cancelAuction)
router.patch('/:id/end', idParamValidator, forceEndAuction)

module.exports = router
