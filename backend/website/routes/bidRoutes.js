const express = require('express')
const router = express.Router()

const {
  placeBid,
  getBidsByAuction,
  getBidsByUser,
  getMyBids,
  getHighestBid,
  getMyWinningBids,
  getMyOutbidBids,
  getBidCount,
} = require('../controllers/bidController')

const { protect } = require('../../middleware/auth')

const {
  auctionIdParamValidator,
  userIdParamValidator,
  placeBidValidator,
  listBidsQueryValidator,
} = require('../validators/bidValidator')

// Public routes
router.get('/auction/:auctionId', auctionIdParamValidator, listBidsQueryValidator, getBidsByAuction)
router.get('/auction/:auctionId/highest', auctionIdParamValidator, getHighestBid)
router.get('/auction/:auctionId/count', auctionIdParamValidator, getBidCount)
router.get('/user/:userId', userIdParamValidator, listBidsQueryValidator, getBidsByUser)

// Protected routes
router.post('/', protect, placeBidValidator, placeBid)
router.get('/me', protect, listBidsQueryValidator, getMyBids)
router.get('/me/winning', protect, listBidsQueryValidator, getMyWinningBids)
router.get('/me/outbid', protect, listBidsQueryValidator, getMyOutbidBids)

module.exports = router
