const { Order, Dispute, ORDER_STATUS, DISPUTE_STATUS } = require('../../website/models/Order')
const NFT = require('../../website/models/NFT')
const User = require('../../website/models/User')
const Listing = require('../../website/models/Listing')
const { LISTING_STATUS } = require('../../website/models/Listing')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination } = require('../../utils/helpers')
const { sendSolFromEscrow } = require('../../services/solanaService')

// ============================
// ORDER MANAGEMENT
// ============================

/**
 * @desc    Get all orders with filters
 * @route   GET /api/admin/orders
 * @access  Private (Admin)
 */
const getAllOrders = asyncHandler(async (req, res, next) => {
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
    filter.$or = [
      { orderNumber: { $regex: search, $options: 'i' } },
    ]
  }

  const total = await Order.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const sort = {}
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1

  const orders = await Order.find(filter)
    .populate('nft', 'title image type price')
    .populate('buyer', 'displayName walletAddress avatar')
    .populate('seller', 'displayName walletAddress avatar')
    .sort(sort)
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, orders, pagination, 'Orders retrieved')
})

/**
 * @desc    Get order by ID (detailed)
 * @route   GET /api/admin/orders/:id
 * @access  Private (Admin)
 */
const getOrderById = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id)
    .populate('nft')
    .populate('buyer', 'displayName walletAddress avatar email')
    .populate('seller', 'displayName walletAddress avatar email')
    .populate('dispute')

  if (!order) {
    return next(new ApiError('Order not found', 404))
  }

  return successResponse(res, order)
})

/**
 * @desc    Update order status
 * @route   PATCH /api/admin/orders/:id/status
 * @access  Private (Admin)
 */
const updateOrderStatus = asyncHandler(async (req, res, next) => {
  const { status, adminNotes } = req.body

  const order = await Order.findById(req.params.id)

  if (!order) {
    return next(new ApiError('Order not found', 404))
  }

  order.status = status

  if (status === ORDER_STATUS.DELIVERED) {
    order.deliveredAt = new Date()
    order.deliveryConfirmedBy = 'admin'
  }

  if (status === ORDER_STATUS.DELIVERED && order.escrow?.status === 'held') {
    // Admin marks as delivered - release escrow to seller
    const populatedOrder = await Order.findById(order._id).populate('seller', 'walletAddress')
    const sellerWallet = populatedOrder?.seller?.walletAddress
    const sellerAmount = order.escrow.amount || order.fees?.sellerAmount || 0
    if (sellerWallet && sellerAmount > 0) {
      try {
        const result = await sendSolFromEscrow(sellerWallet, sellerAmount, `ADMIN DELIVERY - ${order.orderNumber}`)
        order.escrow.status = 'released'
        order.escrow.releasedAt = new Date()
        order.escrow.releaseTransactionHash = result.signature
      } catch (err) {
        console.error(`[ADMIN] Escrow release FAILED for ${order.orderNumber}: ${err.message}`)
        // Keep escrow as 'held' so transfer can be retried
      }
    } else {
      console.error(`[ADMIN] Cannot release escrow for ${order.orderNumber}: sellerWallet=${sellerWallet}, amount=${sellerAmount}`)
    }
  }

  if (status === ORDER_STATUS.CANCELLED) {
    order.cancelledAt = new Date()
    order.cancelledBy = req.admin.id
    order.cancelReason = adminNotes || 'Cancelled by admin'

    // Refund escrow to buyer
    if (order.escrow?.status === 'held') {
      const populatedOrder = await Order.findById(order._id).populate('buyer', 'walletAddress')
      const buyerWallet = populatedOrder?.buyer?.walletAddress
      const refundAmount = order.escrow.amount || 0
      if (buyerWallet && refundAmount > 0) {
        try {
          const result = await sendSolFromEscrow(buyerWallet, refundAmount, `ADMIN CANCEL REFUND - ${order.orderNumber}`)
          order.escrow.status = 'refunded'
          order.escrow.releasedAt = new Date()
          order.escrow.releaseTransactionHash = result.signature
        } catch (err) {
          console.error(`[ADMIN] Refund FAILED for ${order.orderNumber}: ${err.message}`)
          // Keep escrow as 'held' so transfer can be retried
        }
      } else {
        console.error(`[ADMIN] Cannot refund for ${order.orderNumber}: buyerWallet=${buyerWallet}, amount=${refundAmount}`)
      }
    }

    // Restore NFT
    await NFT.findByIdAndUpdate(order.nft, {
      isSold: false,
      isListed: true,
      owner: order.seller,
    })
  }

  await order.save()

  return successResponse(res, {
    id: order._id,
    orderNumber: order.orderNumber,
    status: order.status,
  }, 'Order status updated')
})

// ============================
// DISPUTE MANAGEMENT
// ============================

/**
 * @desc    Get all disputes
 * @route   GET /api/admin/orders/disputes/all
 * @access  Private (Admin)
 */
const getAllDisputes = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status } = req.query

  const filter = {}
  if (status) filter.status = status

  const total = await Dispute.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const disputes = await Dispute.find(filter)
    .populate({
      path: 'order',
      select: 'orderNumber price status',
      populate: [
        { path: 'buyer', select: 'displayName walletAddress avatar' },
        { path: 'seller', select: 'displayName walletAddress avatar' },
        { path: 'nft', select: 'title image' },
      ],
    })
    .populate('openedBy', 'displayName walletAddress')
    .populate('resolvedBy', 'name')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, disputes, pagination, 'Disputes retrieved')
})

/**
 * @desc    Resolve dispute with on-chain SOL transfers
 * @route   PATCH /api/admin/orders/disputes/:id/resolve
 * @access  Private (Admin)
 *
 * Actions:
 * - favor_seller: Release escrow SOL to seller
 * - favor_buyer: Refund escrow SOL to buyer
 * - partial: Split escrow SOL between buyer and seller (requires buyerAmount + sellerAmount)
 */
const resolveDispute = asyncHandler(async (req, res, next) => {
  const { resolution, action, buyerAmount, sellerAmount } = req.body
  // Backward compat: if no action provided, use refundBuyer boolean
  const resolvedAction = action || (req.body.refundBuyer ? 'favor_buyer' : 'favor_seller')

  if (!resolution) {
    return next(new ApiError('Resolution notes are required', 400))
  }

  if (!['favor_buyer', 'favor_seller', 'partial'].includes(resolvedAction)) {
    return next(new ApiError('Action must be favor_buyer, favor_seller, or partial', 400))
  }

  const dispute = await Dispute.findById(req.params.id)

  if (!dispute) {
    return next(new ApiError('Dispute not found', 404))
  }

  if (dispute.status === DISPUTE_STATUS.RESOLVED) {
    return next(new ApiError('Dispute is already resolved', 400))
  }

  const order = await Order.findById(dispute.order)
    .populate('buyer', 'displayName walletAddress')
    .populate('seller', 'displayName walletAddress')

  if (!order) {
    return next(new ApiError('Order not found', 404))
  }

  const escrowAmount = order.escrow?.amount || order.fees?.sellerAmount || 0
  const txResults = []
  let transferFailed = false

  if (resolvedAction === 'favor_buyer') {
    // Full refund to buyer - transfer SOL first, then update DB
    const buyerWallet = order.buyer?.walletAddress
    if (buyerWallet && escrowAmount > 0) {
      try {
        const result = await sendSolFromEscrow(buyerWallet, escrowAmount, `ADMIN DISPUTE REFUND - ${order.orderNumber}`)
        order.escrow.status = 'refunded'
        order.escrow.releasedAt = new Date()
        order.escrow.releaseTransactionHash = result.signature
        dispute.refundIssued = true
        dispute.refundAmount = escrowAmount
        txResults.push({ to: 'buyer', amount: escrowAmount, signature: result.signature })
      } catch (err) {
        console.error(`[ADMIN DISPUTE] Refund FAILED: ${err.message}`)
        txResults.push({ to: 'buyer', amount: escrowAmount, error: err.message })
        transferFailed = true
      }
    } else {
      console.error(`[ADMIN DISPUTE] Cannot refund: buyerWallet=${buyerWallet}, amount=${escrowAmount}`)
    }

    if (transferFailed) {
      return next(new ApiError(`Escrow refund failed. Escrow remains held for retry. Check server logs.`, 500))
    }

    // Only update DB state after successful transfer
    dispute.status = DISPUTE_STATUS.RESOLVED
    dispute.resolution = resolution.trim()
    dispute.resolvedBy = req.admin.id
    dispute.resolvedAt = new Date()

    order.status = ORDER_STATUS.CANCELLED
    order.cancelledAt = new Date()
    order.cancelledBy = req.admin.id
    order.cancelReason = `Dispute resolved: Refund to buyer. ${resolution.trim()}`

    // Restore NFT
    await NFT.findByIdAndUpdate(order.nft, { isSold: false, isListed: false, owner: order.seller._id || order.seller })
    await User.findByIdAndUpdate(order.seller._id || order.seller, {
      $inc: { 'stats.nftsSold': -1, 'stats.totalEarnings': -(order.fees?.sellerAmount || 0) },
    })

  } else if (resolvedAction === 'favor_seller') {
    // Release to seller - transfer SOL first, then update DB
    const sellerWallet = order.seller?.walletAddress
    if (sellerWallet && escrowAmount > 0) {
      try {
        const result = await sendSolFromEscrow(sellerWallet, escrowAmount, `ADMIN DISPUTE RELEASE - ${order.orderNumber}`)
        order.escrow.status = 'released'
        order.escrow.releasedAt = new Date()
        order.escrow.releaseTransactionHash = result.signature
        txResults.push({ to: 'seller', amount: escrowAmount, signature: result.signature })
      } catch (err) {
        console.error(`[ADMIN DISPUTE] Release FAILED: ${err.message}`)
        txResults.push({ to: 'seller', amount: escrowAmount, error: err.message })
        transferFailed = true
      }
    } else {
      console.error(`[ADMIN DISPUTE] Cannot release: sellerWallet=${sellerWallet}, amount=${escrowAmount}`)
    }

    if (transferFailed) {
      return next(new ApiError(`Escrow release failed. Escrow remains held for retry. Check server logs.`, 500))
    }

    // Only update DB state after successful transfer
    dispute.status = DISPUTE_STATUS.RESOLVED
    dispute.resolution = resolution.trim()
    dispute.resolvedBy = req.admin.id
    dispute.resolvedAt = new Date()

    order.status = ORDER_STATUS.DELIVERED
    order.deliveredAt = new Date()
    order.deliveryConfirmedBy = 'admin'

  } else if (resolvedAction === 'partial') {
    // Partial payment split
    const bAmount = parseFloat(buyerAmount) || 0
    const sAmount = parseFloat(sellerAmount) || 0

    if (bAmount + sAmount > escrowAmount) {
      return next(new ApiError(`Total split (${bAmount + sAmount}) exceeds escrow amount (${escrowAmount})`, 400))
    }

    // Send to buyer first
    const buyerWallet = order.buyer?.walletAddress
    if (buyerWallet && bAmount > 0) {
      try {
        const result = await sendSolFromEscrow(buyerWallet, bAmount, `PARTIAL REFUND - ${order.orderNumber}`)
        txResults.push({ to: 'buyer', amount: bAmount, signature: result.signature })
      } catch (err) {
        console.error(`[ADMIN DISPUTE] Partial refund FAILED: ${err.message}`)
        txResults.push({ to: 'buyer', amount: bAmount, error: err.message })
        transferFailed = true
      }
    }

    // Send to seller (even if buyer transfer failed, try seller)
    const sellerWallet = order.seller?.walletAddress
    if (sellerWallet && sAmount > 0) {
      try {
        const result = await sendSolFromEscrow(sellerWallet, sAmount, `PARTIAL RELEASE - ${order.orderNumber}`)
        order.escrow.releaseTransactionHash = result.signature
        txResults.push({ to: 'seller', amount: sAmount, signature: result.signature })
      } catch (err) {
        console.error(`[ADMIN DISPUTE] Partial release FAILED: ${err.message}`)
        txResults.push({ to: 'seller', amount: sAmount, error: err.message })
        transferFailed = true
      }
    }

    if (transferFailed) {
      return next(new ApiError(`One or more transfers failed. Escrow remains held for retry. Results: ${JSON.stringify(txResults)}`, 500))
    }

    // Only update DB state after ALL transfers succeed
    dispute.status = DISPUTE_STATUS.RESOLVED
    dispute.resolution = resolution.trim()
    dispute.resolvedBy = req.admin.id
    dispute.resolvedAt = new Date()
    dispute.refundIssued = bAmount > 0
    dispute.refundAmount = bAmount

    order.escrow.status = 'released'
    order.escrow.releasedAt = new Date()
    order.status = ORDER_STATUS.DELIVERED
    order.deliveredAt = new Date()
    order.deliveryConfirmedBy = 'admin'
  }

  await dispute.save()
  await order.save()

  console.log(`[ADMIN DISPUTE] Resolved: ${order.orderNumber} | Action: ${resolvedAction} | Escrow: ${escrowAmount} SOL`)
  txResults.forEach(tx => console.log(`  → ${tx.to}: ${tx.amount} SOL | ${tx.signature || tx.error}`))

  return successResponse(res, {
    id: dispute._id,
    status: dispute.status,
    resolution: dispute.resolution,
    action: resolvedAction,
    orderStatus: order.status,
    transactions: txResults,
  }, 'Dispute resolved')
})

// ============================
// LISTING MANAGEMENT
// ============================

/**
 * @desc    Get all listings with filters
 * @route   GET /api/admin/listings
 * @access  Private (Admin)
 */
const getAllListings = asyncHandler(async (req, res, next) => {
  const {
    page = 1,
    limit = 20,
    status,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = req.query

  const filter = {}
  if (status) filter.status = status

  const total = await Listing.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const sort = {}
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1

  const listings = await Listing.find(filter)
    .populate('nft', 'title image category type')
    .populate('seller', 'displayName walletAddress avatar')
    .populate('buyer', 'displayName walletAddress')
    .sort(sort)
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, listings, pagination, 'Listings retrieved')
})

/**
 * @desc    Cancel listing (admin force cancel)
 * @route   PATCH /api/admin/listings/:id/cancel
 * @access  Private (Admin)
 */
const cancelListing = asyncHandler(async (req, res, next) => {
  const listing = await Listing.findById(req.params.id)

  if (!listing) {
    return next(new ApiError('Listing not found', 404))
  }

  if (listing.status !== LISTING_STATUS.ACTIVE) {
    return next(new ApiError('Only active listings can be cancelled', 400))
  }

  listing.status = LISTING_STATUS.CANCELLED
  listing.cancelledAt = new Date()
  await listing.save()

  // Update NFT
  await NFT.findByIdAndUpdate(listing.nft, { isListed: false })

  return successResponse(res, {
    id: listing._id,
    status: listing.status,
  }, 'Listing cancelled by admin')
})

module.exports = {
  // Orders
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  // Disputes
  getAllDisputes,
  resolveDispute,
  // Listings
  getAllListings,
  cancelListing,
}
