const Auction = require('../../website/models/Auction')
const Bid = require('../../website/models/Bid')
const { BID_STATUS } = require('../../website/models/Bid')
const NFT = require('../../website/models/NFT')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination } = require('../../utils/helpers')
const { settleAuction, refundBidder, getEscrowPublicKey } = require('../../services/solanaService')

/**
 * @desc    Get all auctions with filters
 * @route   GET /api/admin/auctions
 * @access  Private (Admin)
 */
const getAllAuctions = asyncHandler(async (req, res, next) => {
  const {
    page = 1,
    limit = 20,
    status,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = req.query

  const filter = {}

  if (status) filter.status = status

  if (search) {
    // Search by NFT title - need to find NFT IDs first
    const nfts = await NFT.find({
      title: { $regex: search, $options: 'i' },
    }).select('_id')

    filter.nft = { $in: nfts.map((n) => n._id) }
  }

  const total = await Auction.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const sort = {}
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1

  const auctions = await Auction.find(filter)
    .populate('nft', 'title image category type')
    .populate('seller', 'displayName walletAddress avatar')
    .populate('highestBidder', 'displayName walletAddress')
    .sort(sort)
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, auctions, pagination, 'Auctions retrieved')
})

/**
 * @desc    Get auction by ID with bid history
 * @route   GET /api/admin/auctions/:id
 * @access  Private (Admin)
 */
const getAuctionById = asyncHandler(async (req, res, next) => {
  const auction = await Auction.findById(req.params.id)
    .populate('nft')
    .populate('seller', 'displayName walletAddress avatar email')
    .populate('highestBidder', 'displayName walletAddress')
    .populate('winner', 'displayName walletAddress')

  if (!auction) {
    return next(new ApiError('Auction not found', 404))
  }

  // Get bid history
  const bids = await Bid.find({ auction: auction._id })
    .populate('bidder', 'displayName walletAddress avatar')
    .sort({ amount: -1 })
    .limit(50)

  const auctionData = auction.toObject()
  auctionData.bidHistory = bids

  return successResponse(res, auctionData)
})

/**
 * @desc    Cancel auction (admin force cancel)
 * @route   PATCH /api/admin/auctions/:id/cancel
 * @access  Private (Admin)
 */
const cancelAuction = asyncHandler(async (req, res, next) => {
  const { reason } = req.body

  const auction = await Auction.findById(req.params.id)

  if (!auction) {
    return next(new ApiError('Auction not found', 404))
  }

  if (auction.status === 'cancelled' || auction.status === 'completed') {
    return next(new ApiError(`Cannot cancel a ${auction.status} auction`, 400))
  }

  auction.status = 'cancelled'
  auction.cancelReason = reason || 'Cancelled by admin'
  await auction.save()

  // Refund all bidders their SOL
  let escrowWallet = null
  try { escrowWallet = getEscrowPublicKey() } catch { /* ignore */ }

  const allBids = await Bid.find({ auction: auction._id, status: { $in: ['active', 'pending'] } })
    .populate('bidder', 'displayName walletAddress')

  for (const bid of allBids) {
    const bWallet = bid.bidder?.walletAddress
    if (bWallet && escrowWallet && bid.amount > 0) {
      try {
        await refundBidder(bWallet, bid.amount)
        await Bid.findByIdAndUpdate(bid._id, { status: BID_STATUS.REFUNDED })
        console.log(`[ADMIN CANCEL] Refunded ${bid.amount} SOL → ${bid.bidder?.displayName}`)
      } catch (err) {
        console.error(`[ADMIN CANCEL] Refund FAILED for ${bid.bidder?.displayName}: ${err.message}`)
        await Bid.findByIdAndUpdate(bid._id, { status: 'cancelled' })
      }
    } else {
      await Bid.findByIdAndUpdate(bid._id, { status: 'cancelled' })
    }
  }

  // Mark any remaining bids as cancelled
  await Bid.updateMany(
    { auction: auction._id, status: { $in: ['active', 'pending'] } },
    { status: 'cancelled' }
  )

  // Update NFT listing status
  await NFT.findByIdAndUpdate(auction.nft, { isListed: false })

  return successResponse(res, {
    id: auction._id,
    status: auction.status,
    refundedBids: allBids.length,
  }, 'Auction cancelled by admin')
})

/**
 * @desc    Force end auction (pick winner)
 * @route   PATCH /api/admin/auctions/:id/end
 * @access  Private (Admin)
 */
const forceEndAuction = asyncHandler(async (req, res, next) => {
  const auction = await Auction.findById(req.params.id)
    .populate('nft')

  if (!auction) {
    return next(new ApiError('Auction not found', 404))
  }

  if (auction.status !== 'active') {
    return next(new ApiError('Only active auctions can be ended', 400))
  }

  let escrowWallet = null
  try { escrowWallet = getEscrowPublicKey() } catch { /* ignore */ }

  // If there are bids, mark as completed with winner
  if (auction.bidCount > 0 && auction.highestBidder) {
    auction.status = 'completed'
    auction.winner = auction.highestBidder
    auction.winningBid = parseFloat(auction.currentBid.toFixed(6))
    auction.completedAt = new Date()
    auction.endTime = new Date()

    // Update NFT
    await NFT.findByIdAndUpdate(auction.nft._id, {
      owner: auction.highestBidder,
      isSold: true,
      isListed: false,
      $push: {
        transactionHistory: {
          from: auction.seller,
          to: auction.highestBidder,
          price: auction.currentBid,
          transactionType: 'sale',
          transactionDate: new Date(),
        }
      }
    })

    // Update winning bid
    await Bid.findOneAndUpdate(
      { auction: auction._id, bidder: auction.highestBidder, status: 'active' },
      { status: 'won' }
    )

    // Populate seller for settlement
    await auction.populate('seller', 'displayName walletAddress')
    const sellerWallet = auction.seller?.walletAddress

    // SOL Settlement: distribute winning bid to seller and platform wallets
    const settlementResults = { errors: [] }
    if (sellerWallet && escrowWallet) {
      try {
        const settlement = await settleAuction(auction.currentBid, sellerWallet)
        settlementResults.errors = settlement.errors
        if (settlement.errors.length > 0) {
          console.error(`[ADMIN FORCE END] Settlement had errors:`, settlement.errors)
        }
      } catch (err) {
        console.error(`[ADMIN FORCE END] Settlement FAILED: ${err.message}`)
        settlementResults.errors.push(err.message)
      }
    }

    // Refund losing bidders
    const allBids = await Bid.find({ auction: auction._id, bidder: { $ne: auction.highestBidder } })
      .populate('bidder', 'displayName walletAddress')

    for (const bid of allBids) {
      const bWallet = bid.bidder?.walletAddress
      if (bWallet && escrowWallet && bid.amount > 0) {
        try {
          await refundBidder(bWallet, bid.amount)
          await Bid.findByIdAndUpdate(bid._id, { status: BID_STATUS.REFUNDED })
        } catch (err) {
          console.error(`[ADMIN FORCE END] Refund FAILED for ${bid.bidder?.displayName}: ${err.message}`)
          await Bid.findByIdAndUpdate(bid._id, { status: 'outbid' })
        }
      } else {
        await Bid.findByIdAndUpdate(bid._id, { status: 'outbid' })
      }
    }
  } else {
    // No bids - just end it
    auction.status = 'ended'
    auction.endTime = new Date()

    await NFT.findByIdAndUpdate(auction.nft._id, { isListed: false })
  }

  await auction.save()

  return successResponse(res, {
    id: auction._id,
    status: auction.status,
    winner: auction.winner,
  }, 'Auction ended by admin')
})

/**
 * @desc    Get auction stats
 * @route   GET /api/admin/auctions/stats/overview
 * @access  Private (Admin)
 */
const getAuctionStats = asyncHandler(async (req, res, next) => {
  const stats = await Auction.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalValue: { $sum: '$currentBid' },
        avgBidCount: { $avg: '$bidCount' },
      },
    },
  ])

  const totalBids = await Bid.countDocuments()
  const avgBidAmount = await Bid.aggregate([
    { $group: { _id: null, avg: { $avg: '$amount' } } },
  ])

  return successResponse(res, {
    auctionsByStatus: stats,
    totalBids,
    avgBidAmount: avgBidAmount[0]?.avg || 0,
  }, 'Auction stats retrieved')
})

module.exports = {
  getAllAuctions,
  getAuctionById,
  cancelAuction,
  forceEndAuction,
  getAuctionStats,
}
