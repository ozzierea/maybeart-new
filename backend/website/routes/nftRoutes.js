const express = require('express')
const router = express.Router()

const {
  createNFT,
  createMusicNFT,
  confirmMint,
  getMintTransaction,
  requestAirdrop,
  getWalletBalance,
  getAllNFTs,
  getNFTById,
  getNFTsByCreator,
  getNFTsByOwner,
  getMyCreatedNFTs,
  getMyOwnedNFTs,
  updateNFT,
  deleteNFT,
  toggleListing,
  incrementViews,
  toggleLike,
  getCategories,
} = require('../controllers/nftController')

const { protect } = require('../../middleware/auth')
const { uploadNFT, uploadMusicNFT } = require('../../middleware/upload')

const {
  idParamValidator,
  idOrSlugParamValidator,
  userIdParamValidator,
  createNFTValidator,
  updateNFTValidator,
  listNFTsQueryValidator,
} = require('../validators/nftValidator')

// Public routes (specific patterns before catch-all /:id)
router.get('/categories', getCategories)
router.get('/', listNFTsQueryValidator, getAllNFTs)
router.get('/creator/:userId', userIdParamValidator, getNFTsByCreator)
// Protected routes for current user's NFTs (must be before parameterized routes)
router.get('/created/me', protect, getMyCreatedNFTs)
router.get('/owned/me', protect, getMyOwnedNFTs)
router.get('/owned/:userId', userIdParamValidator, getNFTsByOwner)
router.patch('/:id/view', idOrSlugParamValidator, incrementViews)
router.patch('/:id/like', protect, idOrSlugParamValidator, toggleLike)
router.get('/:id', idOrSlugParamValidator, getNFTById)

// Protected routes
router.post('/music', protect, uploadMusicNFT, createMusicNFT)
router.post('/', protect, uploadNFT, createNFTValidator, createNFT)
router.put('/:id', protect, uploadMusicNFT, updateNFTValidator, updateNFT)
router.delete('/:id', protect, idParamValidator, deleteNFT)
router.patch('/:id/listing', protect, idParamValidator, toggleListing)

// Blockchain routes
router.post('/:id/confirm-mint', protect, idParamValidator, confirmMint)
router.get('/:id/mint-transaction', protect, idParamValidator, getMintTransaction)
router.post('/airdrop', protect, requestAirdrop)
router.get('/balance/:walletAddress', getWalletBalance)

module.exports = router
