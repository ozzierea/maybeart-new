const Listing = require('../models/Listing')
const { LISTING_STATUS } = require('../models/Listing')
const NFT = require('../models/NFT')
const User = require('../models/User')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination } = require('../../utils/helpers')
const { FEE_DISTRIBUTION } = require('../../utils/constants')

/**
 * @desc    Create a fixed-price listing
 * @route   POST /api/listings
 * @access  Private (NFT Owner)
 */
const createListing = asyncHandler(async (req, res, next) => {
  const { nftId, price, expiresAt } = req.body

  // Get NFT
  const nft = await NFT.findById(nftId)

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  // Check ownership
  if (nft.owner.toString() !== req.user.id) {
    return next(new ApiError('You are not the owner of this NFT', 403))
  }

  // Check NFT is available
  if (!nft.isActive || nft.isSold) {
    return next(new ApiError('NFT is not available for listing', 400))
  }

  // Check if already has active listing
  const existingListing = await Listing.findOne({
    nft: nftId,
    status: LISTING_STATUS.ACTIVE,
  })

  if (existingListing) {
    return next(new ApiError('NFT already has an active listing', 400))
  }

  // Create listing
  const listing = await Listing.create({
    nft: nftId,
    seller: req.user.id,
    price: parseFloat(price),
    expiresAt: expiresAt ? new Date(expiresAt) : null,
  })

  // Update NFT
  nft.isListed = true
  nft.listingType = 'fixed'
  nft.price = parseFloat(price)
  await nft.save()

  // Populate
  await listing.populate('nft', 'title image category type')
  await listing.populate('seller', 'displayName walletAddress avatar')

  return successResponse(res, listing, 'Listing created successfully', 201)
})

/**
 * @desc    Get all active listings
 * @route   GET /api/listings
 * @access  Public
 */
const getAllListings = asyncHandler(async (req, res, next) => {
  const {
    page = 1,
    limit = 12,
    minPrice,
    maxPrice,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    seller,
  } = req.query

  const filter = {
    status: LISTING_STATUS.ACTIVE,
  }

  if (minPrice || maxPrice) {
    filter.price = {}
    if (minPrice) filter.price.$gte = parseFloat(minPrice)
    if (maxPrice) filter.price.$lte = parseFloat(maxPrice)
  }

  if (seller) {
    filter.seller = seller
  }

  // Exclude expired listings
  filter.$or = [
    { expiresAt: null },
    { expiresAt: { $gt: new Date() } },
  ]

  const total = await Listing.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const sort = {}
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1

  const listings = await Listing.find(filter)
    .populate('nft', 'title image category type creator')
    .populate('seller', 'displayName walletAddress avatar')
    .sort(sort)
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, listings, pagination, 'Listings retrieved')
})

/**
 * @desc    Get listing by ID
 * @route   GET /api/listings/:id
 * @access  Public
 */
const getListingById = asyncHandler(async (req, res, next) => {
  const listing = await Listing.findById(req.params.id)
    .populate('nft')
    .populate('seller', 'displayName walletAddress avatar isVerified')
    .populate('buyer', 'displayName walletAddress avatar')

  if (!listing) {
    return next(new ApiError('Listing not found', 404))
  }

  return successResponse(res, listing)
})

/**
 * @desc    Get active listing for an NFT
 * @route   GET /api/listings/nft/:nftId
 * @access  Public
 */
const getListingByNFT = asyncHandler(async (req, res, next) => {
  const listing = await Listing.findOne({
    nft: req.params.nftId,
    status: LISTING_STATUS.ACTIVE,
  })
    .populate('nft', 'title image category type')
    .populate('seller', 'displayName walletAddress avatar')

  if (!listing) {
    return next(new ApiError('No active listing found for this NFT', 404))
  }

  return successResponse(res, listing)
})

/**
 * @desc    Get my listings (as seller)
 * @route   GET /api/listings/me
 * @access  Private
 */
const getMyListings = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status } = req.query

  const filter = { seller: req.user.id }

  if (status && Object.values(LISTING_STATUS).includes(status)) {
    filter.status = status
  }

  const total = await Listing.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const listings = await Listing.find(filter)
    .populate('nft', 'title image category type price')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, listings, pagination, 'Your listings retrieved')
})

/**
 * @desc    Buy NFT from listing (digital art instant purchase)
 * @route   POST /api/listings/:id/buy
 * @access  Private
 */
const buyFromListing = asyncHandler(async (req, res, next) => {
  const { transactionHash } = req.body

  const listing = await Listing.findById(req.params.id).populate('nft')

  if (!listing) {
    return next(new ApiError('Listing not found', 404))
  }

  if (listing.status !== LISTING_STATUS.ACTIVE) {
    return next(new ApiError('Listing is not active', 400))
  }

  // Check expiry
  if (listing.expiresAt && new Date() > listing.expiresAt) {
    listing.status = LISTING_STATUS.EXPIRED
    await listing.save()
    return next(new ApiError('Listing has expired', 400))
  }

  // Cannot buy own listing
  if (listing.seller.toString() === req.user.id) {
    return next(new ApiError('You cannot buy your own listing', 400))
  }

  // Calculate fee distribution
  const price = listing.price
  const sellerAmount = parseFloat((price * FEE_DISTRIBUTION.SELLER).toFixed(2))

  // Update listing
  listing.status = LISTING_STATUS.SOLD
  listing.buyer = req.user.id
  listing.soldAt = new Date()
  listing.transactionHash = transactionHash || ''
  await listing.save()

  // Update NFT
  const nft = listing.nft
  nft.isSold = true
  nft.isListed = false
  nft.owner = req.user.id

  nft.transactionHistory.push({
    from: listing.seller,
    to: req.user.id,
    price: price,
    transactionType: 'sale',
    transactionDate: new Date(),
  })

  await nft.save()

  // Update user stats
  await User.findByIdAndUpdate(listing.seller, {
    $inc: {
      'stats.nftsSold': 1,
      'stats.totalEarnings': sellerAmount,
    },
  })

  await User.findByIdAndUpdate(req.user.id, {
    $inc: { 'stats.totalSpent': price },
  })

  return successResponse(res, {
    listingId: listing._id,
    nftId: nft._id,
    price,
    sellerAmount,
  }, 'Purchase successful')
})

/**
 * @desc    Update listing price
 * @route   PUT /api/listings/:id
 * @access  Private (Seller only)
 */
const updateListing = asyncHandler(async (req, res, next) => {
  const { price, expiresAt } = req.body

  const listing = await Listing.findById(req.params.id)

  if (!listing) {
    return next(new ApiError('Listing not found', 404))
  }

  if (listing.seller.toString() !== req.user.id) {
    return next(new ApiError('Not authorized', 403))
  }

  if (listing.status !== LISTING_STATUS.ACTIVE) {
    return next(new ApiError('Listing is not active', 400))
  }

  if (price !== undefined) {
    listing.price = parseFloat(price)
    // Also update NFT price
    await NFT.findByIdAndUpdate(listing.nft, { price: parseFloat(price) })
  }

  if (expiresAt !== undefined) {
    listing.expiresAt = expiresAt ? new Date(expiresAt) : null
  }

  await listing.save()

  await listing.populate('nft', 'title image category type')
  await listing.populate('seller', 'displayName walletAddress avatar')

  return successResponse(res, listing, 'Listing updated')
})

/**
 * @desc    Cancel listing
 * @route   PATCH /api/listings/:id/cancel
 * @access  Private (Seller only)
 */
const cancelListing = asyncHandler(async (req, res, next) => {
  const listing = await Listing.findById(req.params.id)

  if (!listing) {
    return next(new ApiError('Listing not found', 404))
  }

  if (listing.seller.toString() !== req.user.id) {
    return next(new ApiError('Not authorized', 403))
  }

  if (listing.status !== LISTING_STATUS.ACTIVE) {
    return next(new ApiError('Listing is not active', 400))
  }

  listing.status = LISTING_STATUS.CANCELLED
  listing.cancelledAt = new Date()
  await listing.save()

  // Update NFT
  await NFT.findByIdAndUpdate(listing.nft, { isListed: false })

  return successResponse(res, null, 'Listing cancelled')
})

module.exports = {
  createListing,
  getAllListings,
  getListingById,
  getListingByNFT,
  getMyListings,
  buyFromListing,
  updateListing,
  cancelListing,
}
