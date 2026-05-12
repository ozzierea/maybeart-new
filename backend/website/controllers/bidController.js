const Bid = require('../models/Bid')
const { BID_STATUS } = require('../models/Bid')
const Auction = require('../models/Auction')
const User = require('../models/User')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination } = require('../../utils/helpers')
const { AUCTION_STATUS } = require('../../utils/constants')

/**
 * @desc    Place a bid on an auction
 * @route   POST /api/bids
 * @access  Private
 */
const placeBid = asyncHandler(async (req, res, next) => {
  const { auctionId, amount } = req.body

  // Get auction
  const auction = await Auction.findById(auctionId)
    .populate('nft', 'title image owner')

  if (!auction) {
    return next(new ApiError('Auction not found', 404))
  }

  // Check auction is active
  if (auction.status !== AUCTION_STATUS.ACTIVE) {
    return next(new ApiError('Auction is not active', 400))
  }

  // Check auction timing
  const now = new Date()
  if (now < auction.startTime) {
    return next(new ApiError('Auction has not started yet', 400))
  }

  if (now > auction.endTime) {
    return next(new ApiError('Auction has ended', 400))
  }

  // Check bidder is not the seller
  if (auction.seller.toString() === req.user.id) {
    return next(new ApiError('You cannot bid on your own auction', 400))
  }

  // Check bid amount
  const bidAmount = parseFloat(parseFloat(amount).toFixed(6))
  const minBid = auction.getMinNextBid()

  if (bidAmount < minBid) {
    return next(new ApiError(`Minimum bid is ${minBid}`, 400))
  }

  // Mark previous highest bid as outbid (if it's from a different user)
  if (auction.highestBidder && auction.highestBidder.toString() !== req.user.id) {
    await Bid.updateMany(
      { auction: auctionId, isHighestBid: true },
      { isHighestBid: false, status: BID_STATUS.OUTBID }
    )
  }

  // Check if auction should be extended
  let causedExtension = false
  if (auction.shouldExtend()) {
    auction.extend()
    causedExtension = true
  }

  // Check if user already has a bid on this auction — update it instead of creating duplicate
  let bid = await Bid.findOne({ auction: auctionId, bidder: req.user.id })

  if (bid) {
    // Update existing bid
    bid.amount = bidAmount
    bid.status = BID_STATUS.ACTIVE
    bid.isHighestBid = true
    bid.causedExtension = causedExtension
    await bid.save()
  } else {
    // Create new bid
    bid = await Bid.create({
      auction: auctionId,
      nft: auction.nft._id,
      bidder: req.user.id,
      amount: bidAmount,
      status: BID_STATUS.ACTIVE,
      isHighestBid: true,
      causedExtension,
      ipAddress: req.ip || req.connection.remoteAddress,
    })
  }

  // Update auction
  auction.currentBid = bidAmount
  auction.highestBidder = req.user.id
  auction.totalBids += 1
  await auction.save()

  // Populate bid for response
  await bid.populate('bidder', 'displayName walletAddress avatar')

  // Get previous highest bidder info for logging
  const bidderName = bid.bidder?.displayName || 'Unknown'
  const bidderWallet = bid.bidder?.walletAddress || 'N/A'
  const timeLeft = Math.max(0, auction.endTime - new Date())
  const minsLeft = Math.round(timeLeft / 60000)

  console.log('')
  console.log('╔═══════════════════════════════════════════════════════════════╗')
  console.log('║  NEW BID PLACED                                             ║')
  console.log('╠═══════════════════════════════════════════════════════════════╣')
  console.log(`║  NFT:           ${(auction.nft?.title || 'Unknown').padEnd(44)}║`)
  console.log(`║  Bidder:        ${bidderName.padEnd(44)}║`)
  console.log(`║  Wallet:        ${bidderWallet.substring(0, 44).padEnd(44)}║`)
  console.log(`║  Bid Amount:    ${(bidAmount + ' SOL').padEnd(44)}║`)
  console.log(`║  Previous Bid:  ${((auction.currentBid - bidAmount === 0 ? 'First bid!' : (auction.currentBid - (auction.minBidIncrement || 0.01)) + ' SOL')).padEnd(44)}║`)
  console.log(`║  Total Bids:    ${String(auction.totalBids).padEnd(44)}║`)
  console.log(`║  Time Left:     ${(minsLeft > 60 ? Math.floor(minsLeft/60) + 'h ' + (minsLeft%60) + 'm' : minsLeft + ' minutes').padEnd(44)}║`)
  if (causedExtension) {
    console.log(`║  ⚡ EXTENDED:   Auction extended by ${auction.autoExtendMinutes} min (bid in last ${auction.autoExtendMinutes} min) ║`)
  }
  if (auction.reservePrice > 0) {
    const reserveStatus = bidAmount >= auction.reservePrice ? '✓ RESERVE MET' : '✗ Reserve NOT met'
    console.log(`║  Reserve:       ${(reserveStatus + ' (Reserve: ' + auction.reservePrice + ' SOL)').padEnd(44)}║`)
  }
  console.log('╚═══════════════════════════════════════════════════════════════╝')
  console.log('')

  return successResponse(res, {
    bid,
    auction: {
      currentBid: auction.currentBid,
      totalBids: auction.totalBids,
      endTime: auction.endTime,
      wasExtended: causedExtension,
    },
  }, 'Bid placed successfully', 201)
})

/**
 * @desc    Get bids for an auction
 * @route   GET /api/bids/auction/:auctionId
 * @access  Public
 */
const getBidsByAuction = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20 } = req.query

  const filter = { auction: req.params.auctionId }

  const total = await Bid.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const bids = await Bid.find(filter)
    .populate('bidder', 'displayName walletAddress avatar')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, bids, pagination, 'Bids retrieved successfully')
})

/**
 * @desc    Get bids by user
 * @route   GET /api/bids/user/:userId
 * @access  Public
 */
const getBidsByUser = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status } = req.query

  const filter = { bidder: req.params.userId }

  if (status && Object.values(BID_STATUS).includes(status)) {
    filter.status = status
  }

  const total = await Bid.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const bids = await Bid.find(filter)
    .populate('auction', 'startTime endTime status currentBid')
    .populate('nft', 'title image price')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, bids, pagination, 'Bids retrieved successfully')
})

/**
 * @desc    Get my bids (logged in user)
 * @route   GET /api/bids/me
 * @access  Private
 */
const getMyBids = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status } = req.query

  const filter = { bidder: req.user.id }

  if (status && Object.values(BID_STATUS).includes(status)) {
    filter.status = status
  }

  const total = await Bid.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const bids = await Bid.find(filter)
    .populate({
      path: 'auction',
      select: 'startTime endTime status currentBid seller minBidIncrement startingPrice nft winner winningBid',
      populate: {
        path: 'nft',
        select: 'title image price category isMinted mintAddress'
      }
    })
    .populate('nft', 'title image price category isMinted mintAddress')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, bids, pagination, 'Your bids retrieved successfully')
})

/**
 * @desc    Get highest bid for an auction
 * @route   GET /api/bids/auction/:auctionId/highest
 * @access  Public
 */
const getHighestBid = asyncHandler(async (req, res, next) => {
  const bid = await Bid.getHighestBid(req.params.auctionId)

  if (!bid) {
    return successResponse(res, null, 'No bids yet')
  }

  return successResponse(res, bid)
})

/**
 * @desc    Get my active bids (where I'm currently winning)
 * @route   GET /api/bids/me/winning
 * @access  Private
 */
const getMyWinningBids = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20 } = req.query

  const filter = {
    bidder: req.user.id,
    isHighestBid: true,
    status: BID_STATUS.ACTIVE,
  }

  const total = await Bid.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const bids = await Bid.find(filter)
    .populate({
      path: 'auction',
      match: { status: AUCTION_STATUS.ACTIVE },
      select: 'startTime endTime status currentBid',
    })
    .populate('nft', 'title image price category')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  // Filter out bids where auction is null (not active anymore)
  const activeBids = bids.filter(bid => bid.auction !== null)

  return paginatedResponse(res, activeBids, {
    ...pagination,
    total: activeBids.length,
  }, 'Your winning bids retrieved successfully')
})

/**
 * @desc    Get my outbid bids
 * @route   GET /api/bids/me/outbid
 * @access  Private
 */
const getMyOutbidBids = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20 } = req.query

  const filter = {
    bidder: req.user.id,
    status: BID_STATUS.OUTBID,
  }

  const total = await Bid.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const bids = await Bid.find(filter)
    .populate('auction', 'startTime endTime status currentBid highestBidder')
    .populate('nft', 'title image price category')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, bids, pagination, 'Your outbid bids retrieved successfully')
})

/**
 * @desc    Get bid count for an auction
 * @route   GET /api/bids/auction/:auctionId/count
 * @access  Public
 */
const getBidCount = asyncHandler(async (req, res, next) => {
  const count = await Bid.countDocuments({ auction: req.params.auctionId })

  return successResponse(res, { count })
})

module.exports = {
  placeBid,
  getBidsByAuction,
  getBidsByUser,
  getMyBids,
  getHighestBid,
  getMyWinningBids,
  getMyOutbidBids,
  getBidCount,
}
