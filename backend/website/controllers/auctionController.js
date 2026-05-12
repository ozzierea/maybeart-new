const Auction = require('../models/Auction')
const NFT = require('../models/NFT')
const Bid = require('../models/Bid')
const { BID_STATUS } = require('../models/Bid')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination } = require('../../utils/helpers')
const { AUCTION_STATUS } = require('../../utils/constants')
const { settleAuction, refundBidder, getEscrowPublicKey } = require('../../services/solanaService')

/**
 * @desc    Create new auction
 * @route   POST /api/auctions
 * @access  Private (NFT Owner)
 */
const createAuction = asyncHandler(async (req, res, next) => {
  const {
    nftId,
    startingPrice,
    reservePrice,
    minBidIncrement,
    startTime,
    endTime,
    autoExtend,
    autoExtendMinutes,
  } = req.body

  // Get NFT
  const nft = await NFT.findById(nftId)

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  // Check ownership
  if (nft.owner.toString() !== req.user.id) {
    return next(new ApiError('You are not the owner of this NFT', 403))
  }

  // Check NFT is active and listed
  if (!nft.isActive) {
    return next(new ApiError('NFT is not active', 400))
  }

  if (nft.isSold) {
    return next(new ApiError('NFT is already sold', 400))
  }

  // Check if NFT already has an active auction
  const existingAuction = await Auction.findOne({
    nft: nftId,
    status: AUCTION_STATUS.ACTIVE,
  })

  if (existingAuction) {
    return next(new ApiError('NFT already has an active auction', 400))
  }

  // Validate times
  const start = new Date(startTime)
  const end = new Date(endTime)
  const now = new Date()

  if (start < now) {
    return next(new ApiError('Start time cannot be in the past', 400))
  }

  if (end <= start) {
    return next(new ApiError('End time must be after start time', 400))
  }

  // Minimum auction duration: 1 minute
  const minDuration = 60 * 1000
  if (end - start < minDuration) {
    return next(new ApiError('Auction must be at least 1 minute long', 400))
  }

  // Maximum auction duration: 30 days
  const maxDuration = 30 * 24 * 60 * 60 * 1000
  if (end - start > maxDuration) {
    return next(new ApiError('Auction cannot be longer than 30 days', 400))
  }

  // Smart auto-extend: short auctions get shorter extend, long auctions get 5min
  const durationMinutes = (end - start) / 60000
  const defaultExtendMinutes = durationMinutes < 10 ? 1 : durationMinutes < 60 ? 2 : 5

  // Create auction
  const auctionData = {
    nft: nftId,
    seller: req.user.id,
    startingPrice: parseFloat(startingPrice),
    reservePrice: reservePrice ? parseFloat(reservePrice) : 0,
    minBidIncrement: minBidIncrement ? parseFloat(minBidIncrement) : 1,
    startTime: start,
    endTime: end,
    autoExtend: autoExtend !== undefined ? autoExtend : true,
    autoExtendMinutes: autoExtendMinutes ? parseInt(autoExtendMinutes) : defaultExtendMinutes,
  }

  const auction = await Auction.create(auctionData)

  // Update NFT listing type
  nft.listingType = 'auction'
  await nft.save()

  // Populate for response
  await auction.populate('nft', 'title image price category type')
  await auction.populate('seller', 'displayName walletAddress avatar')

  return successResponse(res, auction, 'Auction created successfully', 201)
})

/**
 * @desc    Get all auctions with filters
 * @route   GET /api/auctions
 * @access  Public
 */
const getAllAuctions = asyncHandler(async (req, res, next) => {
  const {
    page = 1,
    limit = 12,
    status,
    seller,
    sortBy = 'endTime',
    sortOrder = 'asc',
  } = req.query

  // Build filter
  const filter = {}

  if (status && Object.values(AUCTION_STATUS).includes(status)) {
    filter.status = status
  } else {
    // Default: show only active auctions
    filter.status = AUCTION_STATUS.ACTIVE
  }

  if (seller) {
    filter.seller = seller
  }

  // Count total
  const total = await Auction.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  // Build sort
  const sort = {}
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1

  // Get auctions
  const auctions = await Auction.find(filter)
    .populate('nft', 'title image price category type creator slug')
    .populate('seller', 'displayName walletAddress avatar')
    .populate('highestBidder', 'displayName walletAddress')
    .sort(sort)
    .skip(pagination.skip)
    .limit(pagination.perPage)

  // Lazy slug generation for auctions missing slugs
  const needsSlugs = auctions.filter(a => !a.slug)
  if (needsSlugs.length > 0) {
    await Promise.all(needsSlugs.map(a => a.save().catch(() => {})))
  }

  return paginatedResponse(res, auctions, pagination, 'Auctions retrieved successfully')
})

/**
 * @desc    Get single auction by ID
 * @route   GET /api/auctions/:id
 * @access  Public
 */
const getAuctionById = asyncHandler(async (req, res, next) => {
  const { id } = req.params
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(id)
  const query = isObjectId ? { _id: id } : { slug: id }

  const auction = await Auction.findOne(query)
    .populate('nft')
    .populate('seller', 'displayName walletAddress avatar isVerified')
    .populate('highestBidder', 'displayName walletAddress avatar')
    .populate('winner', 'displayName walletAddress avatar')

  if (!auction) {
    return next(new ApiError('Auction not found', 404))
  }

  // Also populate NFT's creator
  await auction.populate('nft.creator', 'displayName walletAddress avatar')

  // Lazy slug generation
  if (!auction.slug) {
    await auction.save().catch(() => {})
  }

  return successResponse(res, auction)
})

/**
 * @desc    Get auctions by seller
 * @route   GET /api/auctions/seller/:userId
 * @access  Public
 */
const getAuctionsBySeller = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 12, status } = req.query

  const filter = {
    seller: req.params.userId,
  }

  if (status && Object.values(AUCTION_STATUS).includes(status)) {
    filter.status = status
  }

  const total = await Auction.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const auctions = await Auction.find(filter)
    .populate('nft', 'title image price category type slug')
    .populate('seller', 'displayName walletAddress avatar')
    .populate('highestBidder', 'displayName walletAddress')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  // Lazy slug generation
  const needsSlugs2 = auctions.filter(a => !a.slug)
  if (needsSlugs2.length > 0) {
    await Promise.all(needsSlugs2.map(a => a.save().catch(() => {})))
  }

  return paginatedResponse(res, auctions, pagination, 'Auctions retrieved successfully')
})

/**
 * @desc    Get active auctions (live now)
 * @route   GET /api/auctions/active
 * @access  Public
 */
const getActiveAuctions = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 12 } = req.query
  const now = new Date()

  const filter = {
    status: AUCTION_STATUS.ACTIVE,
    startTime: { $lte: now },
    endTime: { $gt: now },
  }

  const total = await Auction.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const auctions = await Auction.find(filter)
    .populate('nft', 'title image price category type slug')
    .populate('seller', 'displayName walletAddress avatar')
    .populate('highestBidder', 'displayName walletAddress')
    .sort({ endTime: 1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  // Lazy slug generation
  const needsSlugs3 = auctions.filter(a => !a.slug)
  if (needsSlugs3.length > 0) {
    await Promise.all(needsSlugs3.map(a => a.save().catch(() => {})))
  }

  return paginatedResponse(res, auctions, pagination, 'Active auctions retrieved')
})

/**
 * @desc    Get auctions ending soon (within 24 hours)
 * @route   GET /api/auctions/ending-soon
 * @access  Public
 */
const getEndingSoonAuctions = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 12, hours = 24 } = req.query
  const now = new Date()
  const endThreshold = new Date(now.getTime() + parseInt(hours) * 60 * 60 * 1000)

  const filter = {
    status: AUCTION_STATUS.ACTIVE,
    startTime: { $lte: now },
    endTime: { $gt: now, $lte: endThreshold },
  }

  const total = await Auction.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const auctions = await Auction.find(filter)
    .populate('nft', 'title image price category type slug')
    .populate('seller', 'displayName walletAddress avatar')
    .populate('highestBidder', 'displayName walletAddress')
    .sort({ endTime: 1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  // Lazy slug generation
  const needsSlugs4 = auctions.filter(a => !a.slug)
  if (needsSlugs4.length > 0) {
    await Promise.all(needsSlugs4.map(a => a.save().catch(() => {})))
  }

  return paginatedResponse(res, auctions, pagination, 'Ending soon auctions retrieved')
})

/**
 * @desc    Cancel auction
 * @route   PATCH /api/auctions/:id/cancel
 * @access  Private (Seller only)
 */
const cancelAuction = asyncHandler(async (req, res, next) => {
  const { reason } = req.body

  const auction = await Auction.findById(req.params.id)

  if (!auction) {
    return next(new ApiError('Auction not found', 404))
  }

  // Only seller can cancel
  if (auction.seller.toString() !== req.user.id) {
    return next(new ApiError('Not authorized to cancel this auction', 403))
  }

  // Cannot cancel if not active
  if (auction.status !== AUCTION_STATUS.ACTIVE) {
    return next(new ApiError('Auction is not active', 400))
  }

  // Cannot cancel if there are bids
  if (auction.totalBids > 0) {
    return next(new ApiError('Cannot cancel auction with existing bids', 400))
  }

  // Cancel auction
  auction.status = AUCTION_STATUS.CANCELLED
  auction.cancelReason = reason ? reason.trim() : 'Cancelled by seller'
  await auction.save()

  // Revert NFT listing type to fixed
  await NFT.findByIdAndUpdate(auction.nft, { listingType: 'fixed' })

  return successResponse(res, null, 'Auction cancelled successfully')
})

/**
 * @desc    End auction (called by system or manually)
 * @route   PATCH /api/auctions/:id/end
 * @access  Private (Seller or system)
 */
const endAuction = asyncHandler(async (req, res, next) => {
  const auction = await Auction.findById(req.params.id)
    .populate('nft')
    .populate('highestBidder', 'displayName walletAddress')

  if (!auction) {
    return next(new ApiError('Auction not found', 404))
  }

  // Cannot end if not active
  if (auction.status !== AUCTION_STATUS.ACTIVE) {
    return next(new ApiError('Auction is not active', 400))
  }

  // Check if auction time has ended
  const now = new Date()
  if (now < auction.endTime) {
    // Only seller can end early
    if (auction.seller.toString() !== req.user.id) {
      return next(new ApiError('Auction has not ended yet', 400))
    }
  }

  // Determine outcome
  if (auction.totalBids > 0 && auction.reserveMet) {
    // Auction successful - has winner
    auction.status = AUCTION_STATUS.COMPLETED
    auction.winner = auction.highestBidder
    auction.winningBid = parseFloat(auction.currentBid.toFixed(6))
    auction.completedAt = now

    // Mark NFT as sold and transfer ownership to winner
    const winnerId = auction.highestBidder._id || auction.highestBidder
    await NFT.findByIdAndUpdate(auction.nft._id, {
      isSold: true,
      isListed: false,
      owner: winnerId,
      $push: {
        transactionHistory: {
          from: auction.seller,
          to: winnerId,
          price: auction.currentBid,
          transactionType: 'sale',
          transactionDate: now,
        }
      }
    })

    // Mark winning bid status
    await Bid.updateMany(
      { auction: auction._id, bidder: winnerId },
      { status: BID_STATUS.WON }
    )

    // Populate seller for settlement
    await auction.populate('seller', 'displayName walletAddress')
    const sellerWallet = auction.seller?.walletAddress

    // SOL Settlement: distribute winning bid to seller and platform wallets
    let escrowWallet = null
    try { escrowWallet = getEscrowPublicKey() } catch { /* ignore */ }

    const settlementResults = { seller: null, errors: [] }
    if (sellerWallet && escrowWallet) {
      try {
        const settlement = await settleAuction(auction.currentBid, sellerWallet)
        settlementResults.seller = settlement.seller
        settlementResults.errors = settlement.errors
        if (settlement.errors.length > 0) {
          console.error(`[AUCTION END] Settlement had errors:`, settlement.errors)
        }
      } catch (err) {
        console.error(`[AUCTION END] Settlement FAILED for auction ${auction._id}: ${err.message}`)
        settlementResults.errors.push(err.message)
      }
    }

    // Refund losing bidders
    const allBids = await Bid.find({ auction: auction._id })
      .populate('bidder', 'displayName walletAddress')
      .sort({ amount: -1 })

    const losingBids = allBids.filter(b =>
      b.bidder && (b.bidder._id || b.bidder).toString() !== winnerId.toString()
    )

    for (const bid of losingBids) {
      const bWallet = bid.bidder?.walletAddress
      if (bWallet && escrowWallet) {
        try {
          await refundBidder(bWallet, bid.amount)
          await Bid.findByIdAndUpdate(bid._id, { status: BID_STATUS.REFUNDED })
        } catch (err) {
          console.error(`[AUCTION END] Refund FAILED for bidder ${bid.bidder?.displayName}: ${err.message}`)
        }
      }
    }

    // Mark remaining losing bids as refunded in status
    await Bid.updateMany(
      { auction: auction._id, bidder: { $ne: winnerId }, status: { $ne: BID_STATUS.REFUNDED } },
      { status: BID_STATUS.REFUNDED }
    )
  } else {
    // Auction ended without meeting reserve or no bids
    auction.status = AUCTION_STATUS.ENDED

    // Revert NFT listing type
    await NFT.findByIdAndUpdate(auction.nft._id, { listingType: 'fixed' })

    // Refund all bidders (reserve not met)
    let escrowWallet = null
    try { escrowWallet = getEscrowPublicKey() } catch { /* ignore */ }

    const allBids = await Bid.find({ auction: auction._id })
      .populate('bidder', 'displayName walletAddress')

    for (const bid of allBids) {
      const bWallet = bid.bidder?.walletAddress
      if (bWallet && escrowWallet) {
        try {
          await refundBidder(bWallet, bid.amount)
          await Bid.findByIdAndUpdate(bid._id, { status: BID_STATUS.REFUNDED })
        } catch (err) {
          console.error(`[AUCTION END] Refund FAILED for bidder ${bid.bidder?.displayName}: ${err.message}`)
        }
      }
    }
  }

  await auction.save()

  return successResponse(res, {
    status: auction.status,
    winner: auction.winner,
    winningBid: auction.winningBid,
    reserveMet: auction.reserveMet,
  }, `Auction ${auction.status === AUCTION_STATUS.COMPLETED ? 'completed' : 'ended'}`)
})

/**
 * @desc    Get auction for specific NFT
 * @route   GET /api/auctions/nft/:nftId
 * @access  Public
 */
const getAuctionByNFT = asyncHandler(async (req, res, next) => {
  const auction = await Auction.findOne({
    nft: req.params.nftId,
    status: AUCTION_STATUS.ACTIVE,
  })
    .populate('nft', 'title image price category type slug')
    .populate('seller', 'displayName walletAddress avatar')
    .populate('highestBidder', 'displayName walletAddress')

  if (!auction) {
    return next(new ApiError('No active auction found for this NFT', 404))
  }

  // Lazy slug generation
  if (!auction.slug) {
    await auction.save().catch(() => {})
  }

  return successResponse(res, auction)
})

/**
 * @desc    Update auction (before start only)
 * @route   PUT /api/auctions/:id
 * @access  Private (Seller only)
 */
const updateAuction = asyncHandler(async (req, res, next) => {
  const auction = await Auction.findById(req.params.id)

  if (!auction) {
    return next(new ApiError('Auction not found', 404))
  }

  // Only seller can update
  if (auction.seller.toString() !== req.user.id) {
    return next(new ApiError('Not authorized to update this auction', 403))
  }

  // Cannot update if not active
  if (auction.status !== AUCTION_STATUS.ACTIVE) {
    return next(new ApiError('Auction is not active', 400))
  }

  // Cannot update if auction has started
  const now = new Date()
  if (now >= auction.startTime) {
    return next(new ApiError('Cannot update auction after it has started', 400))
  }

  const {
    startingPrice,
    reservePrice,
    minBidIncrement,
    startTime,
    endTime,
    autoExtend,
    autoExtendMinutes,
  } = req.body

  // Update fields
  if (startingPrice !== undefined) auction.startingPrice = parseFloat(startingPrice)
  if (reservePrice !== undefined) auction.reservePrice = parseFloat(reservePrice)
  if (minBidIncrement !== undefined) auction.minBidIncrement = parseFloat(minBidIncrement)
  if (autoExtend !== undefined) auction.autoExtend = autoExtend
  if (autoExtendMinutes !== undefined) auction.autoExtendMinutes = parseInt(autoExtendMinutes)

  // Update times if provided
  if (startTime) {
    const start = new Date(startTime)
    if (start < now) {
      return next(new ApiError('Start time cannot be in the past', 400))
    }
    auction.startTime = start
  }

  if (endTime) {
    const end = new Date(endTime)
    if (end <= auction.startTime) {
      return next(new ApiError('End time must be after start time', 400))
    }
    auction.endTime = end
  }

  await auction.save()

  // Populate for response
  await auction.populate('nft', 'title image price category type')
  await auction.populate('seller', 'displayName walletAddress avatar')

  return successResponse(res, auction, 'Auction updated successfully')
})

/**
 * @desc    Claim NFT after winning auction (mint on blockchain)
 * @route   POST /api/auctions/:id/claim
 * @access  Private (Winner only)
 */
const claimAuctionNFT = asyncHandler(async (req, res, next) => {
  const { mintAddress, signature, metadataUri, imageUri } = req.body

  if (!mintAddress) {
    return next(new ApiError('Mint address is required', 400))
  }

  const auction = await Auction.findById(req.params.id)
    .populate('nft')
    .populate('seller', 'displayName walletAddress')
    .populate('winner', 'displayName walletAddress')

  if (!auction) {
    return next(new ApiError('Auction not found', 404))
  }

  // Only completed auctions can be claimed
  if (auction.status !== AUCTION_STATUS.COMPLETED) {
    return next(new ApiError('Auction is not completed', 400))
  }

  // Only the winner can claim
  const winnerId = auction.winner?._id || auction.winner
  if (winnerId.toString() !== req.user.id) {
    return next(new ApiError('Only the auction winner can claim this NFT', 403))
  }

  const nft = auction.nft
  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  // Check if already minted
  if (nft.mintAddress) {
    return next(new ApiError('NFT already minted on blockchain', 400))
  }

  // Verify on blockchain if service available
  let solanaService
  try {
    solanaService = require('../../services/solanaService')
  } catch { /* ignore */ }

  if (solanaService) {
    try {
      const verification = await solanaService.verifyNFT(mintAddress)
      if (!verification.exists) {
        return next(new ApiError('Could not verify NFT on blockchain', 400))
      }
    } catch (error) {
      console.error('Blockchain verification failed:', error.message)
    }
  }

  // Update NFT with blockchain data
  nft.mintAddress = mintAddress
  nft.mintSignature = signature || null
  nft.mintedAt = new Date()
  nft.isMinted = true

  if (metadataUri) nft.ipfsMetadataUrl = metadataUri
  if (imageUri) {
    nft.ipfsImageUrl = imageUri
    nft.ipfsImageHttpUrl = imageUri
  }

  // Add blockchain mint to transaction history
  nft.transactionHistory.push({
    from: auction.seller._id || auction.seller,
    to: req.user.id,
    price: auction.winningBid,
    transactionType: 'blockchain_mint',
    transactionDate: new Date(),
    txSignature: signature,
  })

  await nft.save()

  // Update seller stats
  const User = require('../models/User')
  await User.findByIdAndUpdate(auction.seller._id || auction.seller, {
    $inc: {
      'stats.nftsSold': 1,
      'stats.totalEarnings': parseFloat((auction.winningBid * 0.75).toFixed(6)),
    },
  })

  const sellerName = auction.seller?.displayName || 'Unknown'
  const winnerName = auction.winner?.displayName || 'Unknown'
  const sellerWallet = auction.seller?.walletAddress || 'unknown'

  console.log('')
  console.log('╔═══════════════════════════════════════════════════════════════╗')
  console.log('║  AUCTION NFT CLAIMED - MINTED ON BLOCKCHAIN!                 ║')
  console.log('╠═══════════════════════════════════════════════════════════════╣')
  console.log(`║  NFT:            ${(nft.title || 'Unknown').substring(0, 43).padEnd(43)}║`)
  console.log(`║  Seller:         ${sellerName.substring(0, 43).padEnd(43)}║`)
  console.log(`║  Winner:         ${winnerName.substring(0, 43).padEnd(43)}║`)
  console.log(`║  Winning Bid:    ${(parseFloat(auction.winningBid.toFixed(4)) + ' SOL').padEnd(43)}║`)
  console.log(`║  Mint Address:   ${mintAddress.substring(0, 43).padEnd(43)}║`)
  console.log(`║  Explorer:       solana.com/address/${mintAddress.substring(0, 22)}...       ║`)
  console.log('╚═══════════════════════════════════════════════════════════════╝')
  console.log('')

  await nft.populate('creator', 'displayName walletAddress avatar')

  return successResponse(res, {
    nft,
    auction: {
      id: auction._id,
      winningBid: auction.winningBid,
      status: auction.status,
    },
  }, 'NFT claimed and minted on blockchain successfully')
})

module.exports = {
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
}
