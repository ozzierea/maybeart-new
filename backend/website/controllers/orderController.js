const { Order, Dispute, ORDER_STATUS, DISPUTE_STATUS } = require('../models/Order')
const NFT = require('../models/NFT')
const User = require('../models/User')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination } = require('../../utils/helpers')
const { sendSolFromEscrow } = require('../../services/solanaService')

// ============================
// ORDER OPERATIONS
// ============================

/**
 * @desc    Create order (purchase physical NFT)
 * @route   POST /api/orders
 * @access  Private
 */
const createOrder = asyncHandler(async (req, res, next) => {
  const { nftId, shippingAddress, buyerNotes, paymentMethod, paymentTransactionHash } = req.body

  // Get NFT
  const nft = await NFT.findById(nftId).populate('owner')

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  // Check if NFT is physical
  if (nft.type !== 'physical') {
    return next(new ApiError('This NFT is not a physical artwork', 400))
  }

  // Check if available (physical NFTs stay listed until order is created)
  if (!nft.isActive || nft.isSold) {
    return next(new ApiError('NFT is not available for purchase', 400))
  }

  // Cannot buy own NFT
  if (nft.owner._id.toString() === req.user.id) {
    return next(new ApiError('You cannot buy your own NFT', 400))
  }

  // Create order with escrow (funds held until buyer confirms delivery)
  const order = await Order.create({
    nft: nftId,
    buyer: req.user.id,
    seller: nft.owner._id,
    price: nft.price,
    shippingAddress,
    buyerNotes: buyerNotes || '',
    paymentMethod: paymentMethod || 'crypto',
    paymentTransactionHash: paymentTransactionHash || '',
    status: ORDER_STATUS.PROCESSING,
    paidAt: new Date(),
    escrow: {
      status: 'held',
      amount: 0, // Will be calculated by pre-save hook
      heldAt: new Date(),
    },
  })

  // Mark NFT as sold
  nft.isSold = true
  nft.isListed = false
  nft.owner = req.user.id

  // Add transaction history
  nft.transactionHistory.push({
    from: order.seller,
    to: req.user.id,
    price: nft.price,
    transactionType: 'sale',
    transactionDate: new Date(),
  })

  await nft.save()

  // Update user stats
  await User.findByIdAndUpdate(order.seller, {
    $inc: {
      'stats.nftsSold': 1,
      'stats.totalEarnings': order.fees.sellerAmount,
    },
  })

  await User.findByIdAndUpdate(req.user.id, {
    $inc: { 'stats.totalSpent': order.price },
  })

  // Populate for response
  await order.populate('nft', 'title image price')
  await order.populate('seller', 'displayName walletAddress')

  console.log('\n==============================================')
  console.log('          ORDER CREATED')
  console.log('==============================================')
  console.log(`Order #:       ${order.orderNumber}`)
  console.log(`NFT:           ${nft.title} (${nftId})`)
  console.log(`Buyer:         ${req.user.displayName || req.user.id}`)
  console.log(`Seller:        ${order.seller?.displayName || order.seller}`)
  console.log(`Price:         ${order.price} SOL`)
  console.log(`Seller Share:  ${order.fees?.sellerAmount || 0} SOL (75%)`)
  console.log(`Escrow Status: ${order.escrow?.status}`)
  console.log(`Escrow Amount: ${order.escrow?.amount || 0} SOL`)
  console.log(`Payment TX:    ${paymentTransactionHash || 'N/A'}`)
  console.log(`Time:          ${new Date().toISOString()}`)
  console.log('==============================================\n')

  return successResponse(res, order, 'Order created successfully', 201)
})

/**
 * @desc    Get my orders (as buyer)
 * @route   GET /api/orders/my-purchases
 * @access  Private
 */
const getMyPurchases = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status } = req.query

  const filter = { buyer: req.user.id }

  if (status && Object.values(ORDER_STATUS).includes(status)) {
    filter.status = status
  }

  const total = await Order.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const orders = await Order.find(filter)
    .populate('nft', 'title image price type description category royaltyPercent isMinted mintAddress')
    .populate('seller', 'displayName walletAddress avatar')
    .populate('dispute')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  console.log(`[PURCHASES] User ${req.user.id} fetched ${orders.length} purchases (page ${page}, total ${total})`)

  return paginatedResponse(res, orders, pagination, 'Purchases retrieved')
})

/**
 * @desc    Get my sales (as seller)
 * @route   GET /api/orders/my-sales
 * @access  Private
 */
const getMySales = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status } = req.query

  const filter = { seller: req.user.id }

  if (status && Object.values(ORDER_STATUS).includes(status)) {
    filter.status = status
  }

  const total = await Order.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const orders = await Order.find(filter)
    .populate('nft', 'title image price type')
    .populate('buyer', 'displayName walletAddress avatar')
    .populate('dispute')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  console.log(`[SALES] User ${req.user.id} fetched ${orders.length} sales (page ${page}, total ${total})`)

  return paginatedResponse(res, orders, pagination, 'Sales retrieved')
})

/**
 * @desc    Get order by ID
 * @route   GET /api/orders/:id
 * @access  Private (buyer or seller only)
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

  // Check authorization
  if (order.buyer._id.toString() !== req.user.id &&
      order.seller._id.toString() !== req.user.id) {
    return next(new ApiError('Not authorized to view this order', 403))
  }

  return successResponse(res, order)
})

/**
 * @desc    Get order by order number
 * @route   GET /api/orders/number/:orderNumber
 * @access  Private
 */
const getOrderByNumber = asyncHandler(async (req, res, next) => {
  const order = await Order.findOne({ orderNumber: req.params.orderNumber })
    .populate('nft', 'title image price type')
    .populate('buyer', 'displayName walletAddress')
    .populate('seller', 'displayName walletAddress')

  if (!order) {
    return next(new ApiError('Order not found', 404))
  }

  // Check authorization
  if (order.buyer._id.toString() !== req.user.id &&
      order.seller._id.toString() !== req.user.id) {
    return next(new ApiError('Not authorized to view this order', 403))
  }

  return successResponse(res, order)
})

/**
 * @desc    Update shipping/tracking (seller only)
 * @route   PATCH /api/orders/:id/shipping
 * @access  Private (Seller only)
 */
const updateShipping = asyncHandler(async (req, res, next) => {
  const { carrier, trackingNumber, trackingUrl, estimatedDelivery, sellerNotes } = req.body

  const order = await Order.findById(req.params.id)

  if (!order) {
    return next(new ApiError('Order not found', 404))
  }

  // Only seller can update shipping
  if (order.seller.toString() !== req.user.id) {
    return next(new ApiError('Only seller can update shipping info', 403))
  }

  // Cannot update if cancelled or disputed
  if ([ORDER_STATUS.CANCELLED, ORDER_STATUS.DISPUTED].includes(order.status)) {
    return next(new ApiError('Cannot update shipping for this order', 400))
  }

  // Update tracking info
  if (carrier !== undefined) order.tracking.carrier = carrier
  if (trackingNumber !== undefined) order.tracking.trackingNumber = trackingNumber
  if (trackingUrl !== undefined) order.tracking.trackingUrl = trackingUrl
  if (estimatedDelivery !== undefined) order.tracking.estimatedDelivery = new Date(estimatedDelivery)
  if (sellerNotes !== undefined) order.sellerNotes = sellerNotes

  // If tracking number added, mark as shipped
  if (trackingNumber && order.status === ORDER_STATUS.PROCESSING) {
    order.status = ORDER_STATUS.SHIPPED
    order.tracking.shippedAt = new Date()
  }

  await order.save()

  console.log('\n==============================================')
  console.log('          SHIPPING UPDATED')
  console.log('==============================================')
  console.log(`Order #:        ${order.orderNumber}`)
  console.log(`Status:         ${order.status}`)
  console.log(`Carrier:        ${order.tracking?.carrier || 'N/A'}`)
  console.log(`Tracking #:     ${order.tracking?.trackingNumber || 'N/A'}`)
  console.log(`Tracking URL:   ${order.tracking?.trackingUrl || 'N/A'}`)
  console.log(`Est. Delivery:  ${order.tracking?.estimatedDelivery || 'N/A'}`)
  console.log(`Shipped At:     ${order.tracking?.shippedAt || 'Not yet'}`)
  console.log(`Seller Notes:   ${order.sellerNotes || 'N/A'}`)
  console.log(`Updated By:     ${req.user.displayName || req.user.id}`)
  console.log(`Time:           ${new Date().toISOString()}`)
  console.log('==============================================\n')

  return successResponse(res, order, 'Shipping info updated')
})

/**
 * @desc    Confirm delivery (buyer only)
 * @route   PATCH /api/orders/:id/delivered
 * @access  Private (Buyer only)
 */
const confirmDelivery = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id)
    .populate('nft', 'title mintAddress')
    .populate('buyer', 'displayName walletAddress')
    .populate('seller', 'displayName walletAddress')

  if (!order) {
    return next(new ApiError('Order not found', 404))
  }

  // Only buyer can confirm
  if (order.buyer._id.toString() !== req.user.id) {
    return next(new ApiError('Only buyer can confirm delivery', 403))
  }

  // Must be shipped first
  if (order.status !== ORDER_STATUS.SHIPPED) {
    return next(new ApiError('Order has not been shipped yet', 400))
  }

  order.status = ORDER_STATUS.DELIVERED
  order.deliveredAt = new Date()
  order.deliveryConfirmedBy = 'buyer'

  // Release escrow - transfer SOL from escrow to seller on-chain
  if (order.escrow && order.escrow.status === 'held') {
    const sellerWallet = order.seller?.walletAddress
    const sellerAmount = order.escrow.amount || order.fees?.sellerAmount || 0
    if (sellerWallet && sellerAmount > 0) {
      try {
        const result = await sendSolFromEscrow(sellerWallet, sellerAmount, `ORDER RELEASE - ${order.orderNumber}`)
        order.escrow.status = 'released'
        order.escrow.releasedAt = new Date()
        order.escrow.releaseTransactionHash = result.signature
        console.log(`[ORDER] Escrow released: ${sellerAmount} SOL → ${sellerWallet} | tx: ${result.signature}`)
      } catch (err) {
        console.error(`[ORDER] Escrow release FAILED for ${order.orderNumber}: ${err.message}`)
        // Keep escrow as 'held' so admin can retry
      }
    } else {
      console.error(`[ORDER] Cannot release escrow for ${order.orderNumber}: sellerWallet=${sellerWallet}, amount=${sellerAmount}`)
    }
  }

  await order.save()

  console.log('\n==============================================')
  console.log('     DELIVERY CONFIRMED - ESCROW RELEASED')
  console.log('==============================================')
  console.log(`Order #:        ${order.orderNumber}`)
  console.log(`NFT:            ${order.nft?.title || 'N/A'}`)
  console.log(`Buyer:          ${order.buyer?.displayName} (${order.buyer?.walletAddress})`)
  console.log(`Seller:         ${order.seller?.displayName} (${order.seller?.walletAddress})`)
  console.log(`Price:          ${order.price} SOL`)
  console.log(`Seller Amount:  ${order.fees?.sellerAmount || 0} SOL`)
  console.log(`Escrow Status:  ${order.escrow?.status}`)
  console.log(`Release TX:     ${order.escrow?.releaseTransactionHash || 'N/A'}`)
  console.log(`Time:           ${new Date().toISOString()}`)
  console.log('==============================================\n')

  return successResponse(res, order, 'Delivery confirmed. Escrow funds released to seller. You can now claim your NFT!')
})

/**
 * @desc    Cancel order
 * @route   PATCH /api/orders/:id/cancel
 * @access  Private (Buyer or Seller)
 */
const cancelOrder = asyncHandler(async (req, res, next) => {
  const { reason } = req.body

  const order = await Order.findById(req.params.id)

  if (!order) {
    return next(new ApiError('Order not found', 404))
  }

  // Check authorization
  const isBuyer = order.buyer.toString() === req.user.id
  const isSeller = order.seller.toString() === req.user.id

  if (!isBuyer && !isSeller) {
    return next(new ApiError('Not authorized', 403))
  }

  // Can only cancel if processing (not shipped yet)
  if (order.status !== ORDER_STATUS.PROCESSING) {
    return next(new ApiError('Cannot cancel order after it has been shipped', 400))
  }

  order.status = ORDER_STATUS.CANCELLED
  order.cancelledAt = new Date()
  order.cancelledBy = req.user.id
  order.cancelReason = reason || 'Cancelled by ' + (isBuyer ? 'buyer' : 'seller')

  // Refund escrow to buyer on-chain
  if (order.escrow && order.escrow.status === 'held') {
    const buyerUser = await User.findById(order.buyer)
    const buyerWallet = buyerUser?.walletAddress || req.user.walletAddress
    const refundAmount = order.escrow.amount || order.fees?.sellerAmount || 0
    if (buyerWallet && refundAmount > 0) {
      try {
        const result = await sendSolFromEscrow(buyerWallet, refundAmount, `ORDER REFUND - ${order.orderNumber}`)
        order.escrow.status = 'refunded'
        order.escrow.releasedAt = new Date()
        order.escrow.releaseTransactionHash = result.signature
        console.log(`[ORDER] Refund sent: ${refundAmount} SOL → ${buyerWallet} | tx: ${result.signature}`)
      } catch (err) {
        console.error(`[ORDER] Refund FAILED for ${order.orderNumber}: ${err.message}`)
        // Keep escrow as 'held' so admin can retry
      }
    } else {
      console.error(`[ORDER] Cannot refund for ${order.orderNumber}: buyerWallet=${buyerWallet}, amount=${refundAmount}`)
    }
  }

  await order.save()

  // Restore NFT availability
  await NFT.findByIdAndUpdate(order.nft, {
    isSold: false,
    isListed: true,
    owner: order.seller,
  })

  console.log('\n==============================================')
  console.log('          ORDER CANCELLED')
  console.log('==============================================')
  console.log(`Order #:       ${order.orderNumber}`)
  console.log(`Cancelled By:  ${isBuyer ? 'Buyer' : 'Seller'} (${req.user.id})`)
  console.log(`Reason:        ${order.cancelReason}`)
  console.log(`Escrow Status: ${order.escrow?.status}`)
  console.log(`Refund TX:     ${order.escrow?.releaseTransactionHash || 'N/A'}`)
  console.log(`Price:         ${order.price} SOL`)
  console.log(`NFT Restored:  Yes (back to seller listing)`)
  console.log(`Time:          ${new Date().toISOString()}`)
  console.log('==============================================\n')

  return successResponse(res, null, 'Order cancelled. Escrow funds refunded.')
})

// ============================
// DISPUTE OPERATIONS
// ============================

/**
 * @desc    Open dispute
 * @route   POST /api/orders/:id/dispute
 * @access  Private (Buyer only)
 *
 * Dispute Process:
 * 1. Buyer opens dispute with reason and category
 * 2. Order status changes to 'disputed', escrow stays 'held'
 * 3. Admin reviews the case (both buyer/seller can add evidence)
 * 4. Admin resolves: refund buyer OR release to seller
 * 5. If refund: admin sends SOL from treasury to buyer's wallet
 *    (blockchain TX already happened, so refund is a new transaction)
 * 6. NFT token stays in buyer's wallet regardless of dispute outcome
 */
const openDispute = asyncHandler(async (req, res, next) => {
  const { reason } = req.body

  const order = await Order.findById(req.params.id)
    .populate('nft', 'title mintAddress')
    .populate('buyer', 'displayName walletAddress')
    .populate('seller', 'displayName walletAddress')

  if (!order) {
    return next(new ApiError('Order not found', 404))
  }

  // Only buyer can open dispute
  if (order.buyer._id.toString() !== req.user.id) {
    return next(new ApiError('Only the buyer can open a dispute', 403))
  }

  // Cannot dispute cancelled or already disputed orders
  if (order.status === ORDER_STATUS.CANCELLED) {
    return next(new ApiError('Cannot dispute a cancelled order', 400))
  }

  // Cannot dispute already delivered (escrow already released)
  if (order.status === ORDER_STATUS.DELIVERED) {
    return next(new ApiError('Cannot dispute after confirming delivery. Escrow has already been released.', 400))
  }

  if (order.dispute) {
    return next(new ApiError('A dispute has already been opened for this order', 400))
  }

  // Create dispute
  const disputeData = {
    order: order._id,
    openedBy: req.user.id,
    reason: reason.trim(),
    status: DISPUTE_STATUS.OPEN,
  }

  const dispute = await Dispute.create(disputeData)

  // If image was uploaded, add as evidence
  if (req.file) {
    const fileUrl = `/uploads/disputes/${req.file.filename}`
    dispute.evidence.push({
      description: reason.trim(),
      fileUrl,
      uploadedAt: new Date(),
      uploadedBy: req.user.id,
    })
    await dispute.save()
  }

  // Update order status (escrow stays held during dispute)
  order.status = ORDER_STATUS.DISPUTED
  order.dispute = dispute._id
  await order.save()

  // Log dispute for admin visibility
  console.log('\n==============================================')
  console.log('          DISPUTE OPENED')
  console.log('==============================================')
  console.log(`Order #:      ${order.orderNumber}`)
  console.log(`NFT:          ${order.nft?.title || 'N/A'}`)
  console.log(`Mint Address: ${order.nft?.mintAddress || 'N/A'}`)
  console.log(`Buyer:        ${order.buyer?.displayName} (${order.buyer?.walletAddress})`)
  console.log(`Seller:       ${order.seller?.displayName} (${order.seller?.walletAddress})`)
  console.log(`Amount:       ${order.price} SOL`)
  console.log(`Escrow:       ${order.escrow?.status} (${order.escrow?.amount} SOL)`)
  console.log(`Reason:       ${reason.trim()}`)
  console.log(`Dispute ID:   ${dispute._id}`)
  console.log(`Time:         ${new Date().toISOString()}`)
  console.log('==============================================\n')

  return successResponse(res, dispute, 'Dispute submitted successfully. Our team will review your case within 48 hours.', 201)
})

/**
 * @desc    Get dispute for order
 * @route   GET /api/orders/:id/dispute
 * @access  Private
 */
const getDispute = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id)

  if (!order) {
    return next(new ApiError('Order not found', 404))
  }

  // Check authorization
  if (order.buyer.toString() !== req.user.id &&
      order.seller.toString() !== req.user.id) {
    return next(new ApiError('Not authorized', 403))
  }

  if (!order.dispute) {
    return next(new ApiError('No dispute found for this order', 404))
  }

  const dispute = await Dispute.findById(order.dispute)
    .populate('openedBy', 'displayName walletAddress')
    .populate('resolvedBy', 'displayName')

  return successResponse(res, dispute)
})

/**
 * @desc    Add evidence to dispute
 * @route   POST /api/orders/:id/dispute/evidence
 * @access  Private (Buyer or Seller)
 */
const addDisputeEvidence = asyncHandler(async (req, res, next) => {
  const { description, fileUrl } = req.body

  const order = await Order.findById(req.params.id)

  if (!order) {
    return next(new ApiError('Order not found', 404))
  }

  // Check authorization
  if (order.buyer.toString() !== req.user.id &&
      order.seller.toString() !== req.user.id) {
    return next(new ApiError('Not authorized', 403))
  }

  if (!order.dispute) {
    return next(new ApiError('No dispute found', 404))
  }

  const dispute = await Dispute.findById(order.dispute)

  if (dispute.status === DISPUTE_STATUS.RESOLVED) {
    return next(new ApiError('Dispute is already resolved', 400))
  }

  dispute.evidence.push({
    description: description.trim(),
    fileUrl: fileUrl || '',
    uploadedAt: new Date(),
    uploadedBy: req.user.id,
  })

  await dispute.save()

  console.log(`[DISPUTE EVIDENCE] User ${req.user.id} added evidence to dispute ${dispute._id} (Order ${order.orderNumber || req.params.id})`)

  return successResponse(res, dispute, 'Evidence added')
})

/**
 * @desc    Resolve dispute (Admin only)
 * @route   PATCH /api/orders/:id/dispute/resolve
 * @access  Private (Admin only)
 *
 * Admin clicks "Refund Buyer" or "Release to Seller" → system auto-updates everything:
 * - Dispute status → resolved
 * - Escrow status → refunded or released
 * - Order status → cancelled (refund) or delivered (release)
 * - NFT restored to seller listing if refund
 * - Stats updated
 *
 * For refund: treasury wallet holds the seller's 75% from the original purchase.
 * Admin must send SOL from treasury to buyer's wallet as a separate blockchain TX,
 * then enter the refund TX hash here so it's recorded.
 */
const resolveDispute = asyncHandler(async (req, res, next) => {
  const { resolution, action, refundTransactionHash } = req.body
  // action: 'refund_buyer' or 'release_seller'

  if (!resolution || !action) {
    return next(new ApiError('Resolution details and action are required', 400))
  }

  if (!['refund_buyer', 'release_seller'].includes(action)) {
    return next(new ApiError('Action must be refund_buyer or release_seller', 400))
  }

  const order = await Order.findById(req.params.id)
    .populate('nft', 'title mintAddress')
    .populate('buyer', 'displayName walletAddress')
    .populate('seller', 'displayName walletAddress')

  if (!order) {
    return next(new ApiError('Order not found', 404))
  }

  if (order.status !== ORDER_STATUS.DISPUTED) {
    return next(new ApiError('Order is not in disputed status', 400))
  }

  if (!order.dispute) {
    return next(new ApiError('No dispute found for this order', 404))
  }

  // Update dispute record
  const dispute = await Dispute.findById(order.dispute)

  if (!dispute || dispute.status === DISPUTE_STATUS.RESOLVED) {
    return next(new ApiError('Dispute is already resolved', 400))
  }

  dispute.status = DISPUTE_STATUS.RESOLVED
  dispute.resolution = resolution.trim()
  dispute.resolvedBy = req.user.id
  dispute.resolvedAt = new Date()

  if (action === 'refund_buyer') {
    // REFUND: Send escrow back to buyer on-chain
    const refundAmount = order.escrow.amount || order.fees.sellerAmount
    const buyerWallet = order.buyer?.walletAddress

    if (buyerWallet && refundAmount > 0) {
      try {
        const result = await sendSolFromEscrow(buyerWallet, refundAmount, `DISPUTE REFUND - ${order.orderNumber}`)
        order.escrow.status = 'refunded'
        order.escrow.releasedAt = new Date()
        order.escrow.releaseTransactionHash = result.signature
        dispute.refundIssued = true
        dispute.refundAmount = refundAmount
        console.log(`[DISPUTE] Refund sent: ${refundAmount} SOL → ${buyerWallet} | tx: ${result.signature}`)
      } catch (err) {
        console.error(`[DISPUTE] Refund FAILED for ${order.orderNumber}: ${err.message}`)
        if (refundTransactionHash) {
          order.escrow.status = 'refunded'
          order.escrow.releasedAt = new Date()
          order.escrow.releaseTransactionHash = refundTransactionHash
          dispute.refundIssued = true
          dispute.refundAmount = refundAmount
        } else {
          // Keep escrow as 'held' so transfer can be retried
          return next(new ApiError(`Escrow refund failed: ${err.message}. Escrow remains held for retry.`, 500))
        }
      }
    } else {
      console.error(`[DISPUTE] Cannot refund for ${order.orderNumber}: buyerWallet=${buyerWallet}, amount=${refundAmount}`)
    }

    // Cancel the order
    order.status = ORDER_STATUS.CANCELLED
    order.cancelledAt = new Date()
    order.cancelledBy = req.user.id
    order.cancelReason = `Dispute resolved: Refund issued to buyer. ${resolution.trim()}`

    // Restore NFT to seller's listing
    await NFT.findByIdAndUpdate(order.nft._id || order.nft, {
      isSold: false,
      isListed: true,
      owner: order.seller._id || order.seller,
    })

    // Reverse seller stats
    await User.findByIdAndUpdate(order.seller._id || order.seller, {
      $inc: {
        'stats.nftsSold': -1,
        'stats.totalEarnings': -(order.fees.sellerAmount || 0),
      },
    })

    console.log('\n==============================================')
    console.log('     DISPUTE RESOLVED → REFUND TO BUYER')
    console.log('==============================================')
    console.log(`Order #:       ${order.orderNumber}`)
    console.log(`Refund Amount: ${refundAmount} SOL`)
    console.log(`Buyer Wallet:  ${buyerWallet}`)
    console.log(`Refund TX:     ${order.escrow.releaseTransactionHash || 'N/A'}`)
    console.log(`Resolution:    ${resolution.trim()}`)
    console.log('==============================================\n')
  } else {
    // RELEASE TO SELLER: Buyer's claim rejected - send SOL to seller
    const sellerWallet = order.seller?.walletAddress
    const sellerAmount = order.escrow.amount || order.fees.sellerAmount

    if (sellerWallet && sellerAmount > 0) {
      try {
        const result = await sendSolFromEscrow(sellerWallet, sellerAmount, `DISPUTE RELEASE - ${order.orderNumber}`)
        order.escrow.status = 'released'
        order.escrow.releasedAt = new Date()
        order.escrow.releaseTransactionHash = result.signature
        console.log(`[DISPUTE] Released: ${sellerAmount} SOL → ${sellerWallet} | tx: ${result.signature}`)
      } catch (err) {
        console.error(`[DISPUTE] Release FAILED for ${order.orderNumber}: ${err.message}`)
        return next(new ApiError(`Escrow release failed: ${err.message}. Escrow remains held for retry.`, 500))
      }
    } else {
      console.error(`[DISPUTE] Cannot release for ${order.orderNumber}: sellerWallet=${sellerWallet}, amount=${sellerAmount}`)
    }

    // Mark as delivered
    order.status = ORDER_STATUS.DELIVERED
    order.deliveredAt = new Date()
    order.deliveryConfirmedBy = 'admin'

    console.log('\n==============================================')
    console.log('     DISPUTE RESOLVED → RELEASED TO SELLER')
    console.log('==============================================')
    console.log(`Order #:        ${order.orderNumber}`)
    console.log(`Seller Amount:  ${sellerAmount} SOL`)
    console.log(`Seller Wallet:  ${sellerWallet}`)
    console.log(`Release TX:     ${order.escrow.releaseTransactionHash || 'N/A'}`)
    console.log(`Resolution:     ${resolution.trim()}`)
    console.log('==============================================\n')
  }

  await dispute.save()
  await order.save()

  return successResponse(res, { order, dispute },
    action === 'refund_buyer'
      ? 'Dispute resolved. Buyer has been refunded.'
      : 'Dispute resolved. Payment released to seller.'
  )
})

/**
 * @desc    Auto-cancel stale orders (not shipped within 7 days)
 * @route   POST /api/orders/auto-cancel-stale
 * @access  Private (Admin only) or called by cron
 *
 * If seller doesn't ship within 7 days:
 * - Order auto-cancelled
 * - Escrow refunded to buyer
 * - NFT restored to seller listing
 */
const autoCancelStaleOrders = asyncHandler(async (req, res, next) => {
  const STALE_DAYS = 7
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - STALE_DAYS)

  // Find processing orders older than 7 days with no shipping
  const staleOrders = await Order.find({
    status: ORDER_STATUS.PROCESSING,
    createdAt: { $lt: cutoffDate },
    'tracking.shippedAt': null,
  }).populate('buyer', 'displayName walletAddress')
    .populate('seller', 'displayName walletAddress')

  const results = []

  for (const order of staleOrders) {
    // Cancel order
    order.status = ORDER_STATUS.CANCELLED
    order.cancelledAt = new Date()
    order.cancelReason = `Auto-cancelled: Seller did not ship within ${STALE_DAYS} days`

    // Refund escrow to buyer on-chain
    if (order.escrow && order.escrow.status === 'held') {
      const buyerWallet = order.buyer?.walletAddress
      const refundAmount = order.escrow.amount || 0
      if (buyerWallet && refundAmount > 0) {
        try {
          const result = await sendSolFromEscrow(buyerWallet, refundAmount, `AUTO-CANCEL REFUND - ${order.orderNumber}`)
          order.escrow.status = 'refunded'
          order.escrow.releasedAt = new Date()
          order.escrow.releaseTransactionHash = result.signature
        } catch (err) {
          console.error(`[AUTO-CANCEL] Refund FAILED for ${order.orderNumber}: ${err.message}`)
          // Keep escrow as 'held' so admin can retry manually
        }
      }
    }

    await order.save()

    // Restore NFT
    await NFT.findByIdAndUpdate(order.nft, {
      isSold: false,
      isListed: true,
      owner: order.seller._id || order.seller,
    })

    console.log(`[AUTO-CANCEL] Order ${order.orderNumber} cancelled - seller didn't ship in ${STALE_DAYS} days`)
    console.log(`  Buyer: ${order.buyer?.displayName} (${order.buyer?.walletAddress})`)
    console.log(`  Seller: ${order.seller?.displayName} (${order.seller?.walletAddress})`)
    console.log(`  Refund TX: ${order.escrow?.releaseTransactionHash || 'N/A'}`)

    results.push({
      orderNumber: order.orderNumber,
      buyer: order.buyer?.walletAddress,
      seller: order.seller?.walletAddress,
      amount: order.price,
    })
  }

  return successResponse(res, {
    cancelled: results.length,
    orders: results,
  }, `${results.length} stale order(s) auto-cancelled and refunded`)
})

// ============================
// CLAIM NFT (after delivery)
// ============================

/**
 * @desc    Claim NFT after delivery confirmation (buyer mints to their wallet)
 * @route   POST /api/orders/:id/claim
 * @access  Private (Buyer only)
 *
 * Physical NFT flow:
 * 1. Buyer pays → money goes to escrow (no minting)
 * 2. Seller ships artwork
 * 3. Buyer confirms delivery → escrow released to seller
 * 4. Buyer clicks "Claim NFT" → mints NFT to their wallet (this endpoint records it)
 *
 * This endpoint records the mint data after the buyer mints on-chain.
 */
const claimOrderNFT = asyncHandler(async (req, res, next) => {
  const { mintAddress, signature, metadataUri, imageUri } = req.body

  if (!mintAddress) {
    return next(new ApiError('Mint address is required', 400))
  }

  const order = await Order.findById(req.params.id)
    .populate('nft', 'title image price type creator')
    .populate('buyer', 'displayName walletAddress')
    .populate('seller', 'displayName walletAddress')

  if (!order) {
    return next(new ApiError('Order not found', 404))
  }

  // Only buyer can claim
  if (order.buyer._id.toString() !== req.user.id) {
    return next(new ApiError('Only the buyer can claim this NFT', 403))
  }

  // Must be delivered first
  if (order.status !== ORDER_STATUS.DELIVERED) {
    return next(new ApiError('Order must be delivered before claiming NFT', 400))
  }

  // Check not already claimed
  if (order.nftClaimed) {
    return next(new ApiError('NFT has already been claimed for this order', 400))
  }

  // Update order with claim data
  order.nftClaimed = true
  order.nftClaimedAt = new Date()
  order.nftMintAddress = mintAddress
  order.nftMintSignature = signature || ''

  await order.save()

  // Update NFT with blockchain data
  const nft = await NFT.findById(order.nft._id || order.nft)
  if (nft) {
    nft.mintAddress = mintAddress
    nft.mintSignature = signature || null
    nft.mintedAt = new Date()
    nft.isMinted = true
    nft.owner = req.user.id

    if (metadataUri) nft.ipfsMetadataUrl = metadataUri
    if (imageUri) {
      nft.ipfsImageUrl = imageUri
      nft.ipfsImageHttpUrl = imageUri
    }

    // Record blockchain mint in transaction history
    nft.transactionHistory.push({
      from: order.seller._id || order.seller,
      to: req.user.id,
      price: order.price,
      transactionType: 'blockchain_mint',
      transactionDate: new Date(),
      txSignature: signature || '',
    })

    await nft.save()
  }

  console.log('\n==============================================')
  console.log('     NFT CLAIMED - PHYSICAL ART ORDER')
  console.log('==============================================')
  console.log(`Order #:        ${order.orderNumber}`)
  console.log(`NFT:            ${order.nft?.title || 'N/A'}`)
  console.log(`Mint Address:   ${mintAddress}`)
  console.log(`Buyer:          ${order.buyer?.displayName} (${order.buyer?.walletAddress})`)
  console.log(`Seller:         ${order.seller?.displayName} (${order.seller?.walletAddress})`)
  console.log(`Price:          ${order.price} SOL`)
  console.log(`Metadata URI:   ${metadataUri || 'N/A'}`)
  console.log(`Time:           ${new Date().toISOString()}`)
  console.log('==============================================\n')

  return successResponse(res, order, 'NFT claimed successfully! It is now in your wallet.')
})

module.exports = {
  // Orders
  createOrder,
  getMyPurchases,
  getMySales,
  getOrderById,
  getOrderByNumber,
  updateShipping,
  confirmDelivery,
  cancelOrder,
  // Claims
  claimOrderNFT,
  // Disputes
  openDispute,
  getDispute,
  addDisputeEvidence,
  resolveDispute,
  // Admin
  autoCancelStaleOrders,
}
