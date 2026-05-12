const express = require('express')
const router = express.Router()

const {
  createListing,
  getAllListings,
  getListingById,
  getListingByNFT,
  getMyListings,
  buyFromListing,
  updateListing,
  cancelListing,
} = require('../controllers/listingController')

const { protect } = require('../../middleware/auth')

const {
  idParamValidator,
  nftIdParamValidator,
  createListingValidator,
  updateListingValidator,
  buyListingValidator,
  listingsQueryValidator,
} = require('../validators/listingValidator')

// Protected routes (before catch-all /:id)
router.get('/user/me', protect, listingsQueryValidator, getMyListings)

// Public routes (specific patterns before catch-all /:id)
router.get('/', listingsQueryValidator, getAllListings)
router.get('/nft/:nftId', nftIdParamValidator, getListingByNFT)
router.get('/:id', idParamValidator, getListingById)
router.post('/', protect, createListingValidator, createListing)
router.put('/:id', protect, updateListingValidator, updateListing)
router.post('/:id/buy', protect, buyListingValidator, buyFromListing)
router.patch('/:id/cancel', protect, idParamValidator, cancelListing)

module.exports = router
