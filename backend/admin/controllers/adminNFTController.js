const NFT = require('../../website/models/NFT')
const Auction = require('../../website/models/Auction')
const Listing = require('../../website/models/Listing')
const Agreement = require('../../website/models/Agreement')
const RoyaltyShare = require('../../website/models/RoyaltyShare')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination } = require('../../utils/helpers')
const { NFT_CATEGORIES } = require('../../utils/constants')

/**
 * @desc    Get all NFTs with filters
 * @route   GET /api/admin/nfts
 * @access  Private (Admin)
 */
const getAllNFTs = asyncHandler(async (req, res, next) => {
  const {
    page = 1,
    limit = 20,
    search,
    category,
    type,
    isActive,
    isFeatured,
    isSold,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = req.query

  const filter = {}

  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ]
  }

  if (category) filter.category = category
  if (type) filter.type = type
  if (isActive !== undefined) filter.isActive = isActive === 'true'
  if (isFeatured !== undefined) filter.isFeatured = isFeatured === 'true'
  if (isSold !== undefined) filter.isSold = isSold === 'true'

  const total = await NFT.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const sort = {}
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1

  const nfts = await NFT.find(filter)
    .populate('creator', 'displayName walletAddress avatar')
    .populate('owner', 'displayName walletAddress')
    .sort(sort)
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, nfts, pagination, 'NFTs retrieved')
})

/**
 * @desc    Get NFT by ID (detailed with history)
 * @route   GET /api/admin/nfts/:id
 * @access  Private (Admin)
 */
const getNFTById = asyncHandler(async (req, res, next) => {
  const nft = await NFT.findById(req.params.id)
    .populate('creator', 'displayName walletAddress avatar email')
    .populate('owner', 'displayName walletAddress avatar')

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  // Get related auctions, listings, agreements, and royalty shares
  const [auctions, listings, agreements, royaltyShares] = await Promise.all([
    Auction.find({ nft: nft._id })
      .select('status currentBid startTime endTime bidCount')
      .sort({ createdAt: -1 })
      .limit(5),
    Listing.find({ nft: nft._id })
      .select('status price seller buyer soldAt')
      .sort({ createdAt: -1 })
      .limit(5),
    Agreement.find({ nft: nft._id })
      .populate('signer', 'displayName walletAddress avatar')
      .sort({ createdAt: -1 }),
    RoyaltyShare.find({ nft: nft._id })
      .populate('owner', 'displayName walletAddress avatar')
      .populate('seller', 'displayName walletAddress')
      .sort({ createdAt: -1 }),
  ])

  const nftData = nft.toObject()
  nftData.relatedAuctions = auctions
  nftData.relatedListings = listings
  nftData.agreements = agreements
  nftData.royaltyShares = royaltyShares

  return successResponse(res, nftData)
})

/**
 * @desc    Toggle NFT active status
 * @route   PATCH /api/admin/nfts/:id/active
 * @access  Private (Admin)
 */
const toggleNFTActive = asyncHandler(async (req, res, next) => {
  const { reason } = req.body

  const nft = await NFT.findById(req.params.id)

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  // Toggle hidden state: hide from public gallery but keep on user's dashboard
  const isCurrentlyHidden = !nft.isListed && nft.hiddenAt

  if (isCurrentlyHidden) {
    // Unhiding - restore to gallery
    nft.isListed = true
    nft.isActive = true
    nft.hiddenAt = undefined
    nft.adminNote = ''
    nft.adminNoteUpdatedAt = undefined
  } else {
    // Hiding - remove from public gallery but keep visible on user dashboard
    nft.isListed = false    // Remove from public gallery
    nft.isActive = true     // Keep visible on user's own dashboard
    nft.hiddenAt = new Date()
    if (reason) {
      nft.adminNote = reason
      nft.adminNoteUpdatedAt = new Date()
    } else {
      nft.adminNote = 'Your NFT has an issue — please fix within 24 hours or it will be deleted.'
      nft.adminNoteUpdatedAt = new Date()
    }
  }

  await nft.save()

  return successResponse(res, {
    id: nft._id,
    title: nft.title,
    isActive: nft.isActive,
    isListed: nft.isListed,
    adminNote: nft.adminNote,
  }, `NFT ${isCurrentlyHidden ? 'restored to gallery' : 'hidden from gallery'}`)
})

/**
 * @desc    Toggle NFT featured status
 * @route   PATCH /api/admin/nfts/:id/feature
 * @access  Private (Admin)
 */
const toggleNFTFeatured = asyncHandler(async (req, res, next) => {
  const nft = await NFT.findById(req.params.id)

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  nft.isFeatured = !nft.isFeatured
  await nft.save()

  return successResponse(res, {
    id: nft._id,
    title: nft.title,
    isFeatured: nft.isFeatured,
  }, `NFT ${nft.isFeatured ? 'featured' : 'unfeatured'}`)
})

/**
 * @desc    Delete NFT permanently
 * @route   DELETE /api/admin/nfts/:id
 * @access  Private (Admin/Super Admin)
 */
const deleteNFT = asyncHandler(async (req, res, next) => {
  const nft = await NFT.findById(req.params.id)

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  // Cancel any active auctions
  await Auction.updateMany(
    { nft: nft._id, status: 'active' },
    { status: 'cancelled', cancelReason: 'NFT removed by admin' }
  )

  // Cancel any active listings
  await Listing.updateMany(
    { nft: nft._id, status: 'active' },
    { status: 'cancelled' }
  )

  // Permanently delete from database
  await NFT.findByIdAndDelete(nft._id)

  return successResponse(res, null, 'NFT permanently deleted')
})

/**
 * @desc    Get NFT categories stats
 * @route   GET /api/admin/nfts/stats/categories
 * @access  Private (Admin)
 */
const getCategoryStats = asyncHandler(async (req, res, next) => {
  const stats = await NFT.aggregate([
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
        activeCount: {
          $sum: { $cond: ['$isActive', 1, 0] },
        },
        avgPrice: { $avg: '$price' },
      },
    },
    { $sort: { count: -1 } },
  ])

  return successResponse(res, stats, 'Category stats retrieved')
})

/**
 * @desc    Update admin note on NFT
 * @route   PUT /api/admin/nfts/:id/note
 * @access  Private (Admin)
 */
const updateAdminNote = asyncHandler(async (req, res, next) => {
  const { note } = req.body

  const nft = await NFT.findById(req.params.id)

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  nft.adminNote = note || ''
  nft.adminNoteUpdatedAt = new Date()
  await nft.save()

  return successResponse(res, {
    id: nft._id,
    adminNote: nft.adminNote,
  }, 'Admin note updated')
})

module.exports = {
  getAllNFTs,
  getNFTById,
  toggleNFTActive,
  toggleNFTFeatured,
  deleteNFT,
  getCategoryStats,
  updateAdminNote,
}
