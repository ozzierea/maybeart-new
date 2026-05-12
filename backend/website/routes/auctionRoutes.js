const express = require('express')
const router = express.Router()

const {
  createAuction,
  getAllAuctions,
  getAuctionById,
  getAuctionsBySeller,
  getActiveAuctions,
  getEndingSoonAuctions,
  cancelAuction,
  endAuction,
  getAuctionByNFT,
  updateAuction,
  claimAuctionNFT,
} = require('../controllers/auctionController')

const { protect } = require('../../middleware/auth')

const {
  idParamValidator,
  idOrSlugParamValidator,
  userIdParamValidator,
  nftIdParamValidator,
  createAuctionValidator,
  updateAuctionValidator,
  cancelAuctionValidator,
  listAuctionsQueryValidator,
  endingSoonQueryValidator,
} = require('../validators/auctionValidator')

// Public routes
router.get('/active', listAuctionsQueryValidator, getActiveAuctions)
router.get('/ending-soon', endingSoonQueryValidator, getEndingSoonAuctions)
router.get('/seller/:userId', userIdParamValidator, listAuctionsQueryValidator, getAuctionsBySeller)
router.get('/nft/:nftId', nftIdParamValidator, getAuctionByNFT)
router.get('/', listAuctionsQueryValidator, getAllAuctions)
router.get('/:id', idOrSlugParamValidator, getAuctionById)

// Protected routes
router.post('/', protect, createAuctionValidator, createAuction)
router.put('/:id', protect, updateAuctionValidator, updateAuction)
router.patch('/:id/cancel', protect, cancelAuctionValidator, cancelAuction)
router.patch('/:id/end', protect, idParamValidator, endAuction)
router.post('/:id/claim', protect, idParamValidator, claimAuctionNFT)

module.exports = router
