const TokenPurchase = require('../models/TokenPurchase')
const { PURCHASE_STATUS, PAYMENT_METHOD } = require('../models/TokenPurchase')
const User = require('../models/User')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination } = require('../../utils/helpers')
const { TOKEN } = require('../../utils/constants')
const {
  sendPurchaseRewards,
  sendBuyerGiftTokens,
  sendArtistRewardTokens,
  getTokenBalanceForWallet,
  TOKEN_REWARDS,
} = require('../../services/tokenRewardService')

/**
 * @desc    Get token price and purchase info
 * @route   GET /api/tokens/price
 * @access  Public
 */
const getTokenPrice = asyncHandler(async (req, res, next) => {
  return successResponse(res, {
    pricePerToken: TOKEN.PRICE_SOL,
    currency: 'SOL',
    minPurchase: TOKEN.MIN_PURCHASE,
    cardFeePercent: TOKEN.CARD_FEE_PERCENT * 100, // Convert to percentage
  })
})

/**
 * @desc    Calculate purchase total
 * @route   POST /api/tokens/calculate
 * @access  Public
 */
const calculatePurchase = asyncHandler(async (req, res, next) => {
  const { amount, paymentMethod } = req.body
  const tokenAmount = parseInt(amount)

  if (tokenAmount < TOKEN.MIN_PURCHASE) {
    return next(new ApiError(`Minimum purchase is ${TOKEN.MIN_PURCHASE} tokens`, 400))
  }

  const subtotal = tokenAmount * TOKEN.PRICE_SOL

  // Calculate fee based on payment method
  let fee = 0
  let feePercent = 0

  if (paymentMethod === PAYMENT_METHOD.CARD) {
    feePercent = TOKEN.CARD_FEE_PERCENT
    fee = subtotal * feePercent
  }

  const total = subtotal + fee

  return successResponse(res, {
    tokenAmount,
    pricePerToken: TOKEN.PRICE_SOL,
    subtotal: parseFloat(subtotal.toFixed(4)),
    fee: parseFloat(fee.toFixed(4)),
    feePercent: feePercent * 100,
    total: parseFloat(total.toFixed(4)),
    currency: 'SOL',
  })
})

/**
 * @desc    Initiate token purchase
 * @route   POST /api/tokens/purchase
 * @access  Private
 */
const initiatePurchase = asyncHandler(async (req, res, next) => {
  const { amount, paymentMethod } = req.body
  const tokenAmount = parseInt(amount)

  if (tokenAmount < TOKEN.MIN_PURCHASE) {
    return next(new ApiError(`Minimum purchase is ${TOKEN.MIN_PURCHASE} tokens`, 400))
  }

  if (!Object.values(PAYMENT_METHOD).includes(paymentMethod)) {
    return next(new ApiError('Invalid payment method', 400))
  }

  const subtotal = tokenAmount * TOKEN.PRICE_SOL

  // Calculate fee
  let fee = 0
  let feePercent = 0

  if (paymentMethod === PAYMENT_METHOD.CARD) {
    feePercent = TOKEN.CARD_FEE_PERCENT
    fee = subtotal * feePercent
  }

  const total = subtotal + fee

  // Create purchase record
  const purchase = await TokenPurchase.create({
    user: req.user.id,
    tokenAmount,
    pricePerToken: TOKEN.PRICE_SOL,
    subtotal: parseFloat(subtotal.toFixed(4)),
    fee: parseFloat(fee.toFixed(4)),
    feePercent,
    totalAmount: parseFloat(total.toFixed(4)),
    paymentMethod,
    status: PURCHASE_STATUS.PENDING,
    ipAddress: req.ip || req.connection.remoteAddress,
  })

  // In a real implementation, you would:
  // - For card: Create a Stripe PaymentIntent and return clientSecret
  // - For crypto: Generate a payment address and return it

  return successResponse(res, {
    purchaseId: purchase._id,
    tokenAmount,
    total: purchase.totalAmount,
    currency: 'SOL',
    status: purchase.status,
    // In production, include payment provider details here
    // paymentIntent: { clientSecret: '...' } for Stripe
    // paymentAddress: '...' for crypto
  }, 'Purchase initiated', 201)
})

/**
 * @desc    Complete token purchase (webhook or confirmation)
 * @route   POST /api/tokens/purchase/:id/complete
 * @access  Private
 */
const completePurchase = asyncHandler(async (req, res, next) => {
  const { transactionHash, paymentIntentId } = req.body

  const purchase = await TokenPurchase.findById(req.params.id)

  if (!purchase) {
    return next(new ApiError('Purchase not found', 404))
  }

  // Verify ownership
  if (purchase.user.toString() !== req.user.id) {
    return next(new ApiError('Not authorized', 403))
  }

  // Check status
  if (purchase.status !== PURCHASE_STATUS.PENDING) {
    return next(new ApiError(`Purchase is already ${purchase.status}`, 400))
  }

  // Update purchase
  purchase.status = PURCHASE_STATUS.COMPLETED
  purchase.completedAt = new Date()

  if (transactionHash) {
    purchase.transactionHash = transactionHash
  }

  if (paymentIntentId) {
    purchase.paymentIntentId = paymentIntentId
  }

  await purchase.save()

  // Add tokens to user
  await User.findByIdAndUpdate(req.user.id, {
    $inc: { availableTokens: purchase.tokenAmount },
  })

  return successResponse(res, {
    purchaseId: purchase._id,
    tokenAmount: purchase.tokenAmount,
    status: purchase.status,
  }, 'Purchase completed successfully')
})

/**
 * @desc    Get my token balance
 * @route   GET /api/tokens/balance
 * @access  Private
 */
const getMyBalance = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id)
    .select('availableTokens stakedTokens walletAddress')

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  // Sync on-chain balance if DB is behind
  if (user.walletAddress) {
    try {
      const onChainBalance = await getTokenBalanceForWallet(user.walletAddress)
      if (onChainBalance > user.availableTokens) {
        user.availableTokens = onChainBalance
        await user.save()
      }
    } catch (err) {
      // Don't fail if on-chain query fails
    }
  }

  return successResponse(res, {
    available: user.availableTokens,
    staked: user.stakedTokens,
    total: user.availableTokens + user.stakedTokens,
  })
})

/**
 * @desc    Get my purchase history
 * @route   GET /api/tokens/history
 * @access  Private
 */
const getMyPurchaseHistory = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status } = req.query

  const filter = { user: req.user.id }

  if (status && Object.values(PURCHASE_STATUS).includes(status)) {
    filter.status = status
  }

  const total = await TokenPurchase.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const purchases = await TokenPurchase.find(filter)
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  // Get total purchased
  const totalPurchased = await TokenPurchase.getUserTotalPurchased(req.user.id)

  return paginatedResponse(res, {
    purchases,
    totalTokensPurchased: totalPurchased,
  }, pagination, 'Purchase history retrieved')
})

/**
 * @desc    Get purchase by ID
 * @route   GET /api/tokens/purchase/:id
 * @access  Private
 */
const getPurchaseById = asyncHandler(async (req, res, next) => {
  const purchase = await TokenPurchase.findById(req.params.id)

  if (!purchase) {
    return next(new ApiError('Purchase not found', 404))
  }

  // Verify ownership
  if (purchase.user.toString() !== req.user.id) {
    return next(new ApiError('Not authorized', 403))
  }

  return successResponse(res, purchase)
})

/**
 * @desc    Cancel pending purchase
 * @route   POST /api/tokens/purchase/:id/cancel
 * @access  Private
 */
const cancelPurchase = asyncHandler(async (req, res, next) => {
  const purchase = await TokenPurchase.findById(req.params.id)

  if (!purchase) {
    return next(new ApiError('Purchase not found', 404))
  }

  // Verify ownership
  if (purchase.user.toString() !== req.user.id) {
    return next(new ApiError('Not authorized', 403))
  }

  // Can only cancel pending purchases
  if (purchase.status !== PURCHASE_STATUS.PENDING) {
    return next(new ApiError('Can only cancel pending purchases', 400))
  }

  purchase.status = PURCHASE_STATUS.FAILED
  purchase.errorMessage = 'Cancelled by user'
  await purchase.save()

  return successResponse(res, null, 'Purchase cancelled')
})

/**
 * @desc    Get token stats (public)
 * @route   GET /api/tokens/stats
 * @access  Public
 */
const getTokenStats = asyncHandler(async (req, res, next) => {
  const stats = await TokenPurchase.getTotalSales()

  return successResponse(res, {
    ...stats,
    pricePerToken: TOKEN.PRICE_SOL,
    currency: 'SOL',
  })
})

/**
 * @desc    Send purchase rewards ($MAYBEART tokens to buyer + artist)
 * @route   POST /api/tokens/reward/purchase
 * @access  Private
 *
 * Called by frontend after successful NFT purchase.
 * Sends gift tokens to buyer and 5% worth tokens to artist.
 */
const sendPurchaseReward = asyncHandler(async (req, res, next) => {
  const { buyerWallet, artistWallet, salePriceSol, nftId, txSignature } = req.body

  if (!buyerWallet || !artistWallet || !salePriceSol) {
    return next(new ApiError('buyerWallet, artistWallet, and salePriceSol are required', 400))
  }

  if (salePriceSol <= 0) {
    return next(new ApiError('salePriceSol must be positive', 400))
  }

  console.log(`[TOKEN-REWARD] Purchase reward requested:`)
  console.log(`  Buyer: ${buyerWallet}`)
  console.log(`  Artist: ${artistWallet}`)
  console.log(`  Sale: ${salePriceSol} SOL`)
  console.log(`  NFT: ${nftId || 'N/A'}`)
  console.log(`  Payment TX: ${txSignature || 'N/A'}`)

  try {
    const results = await sendPurchaseRewards(buyerWallet, artistWallet, salePriceSol)

    // Update user token balances in DB
    if (results.buyerReward && results.buyerReward.success) {
      await User.findOneAndUpdate(
        { walletAddress: buyerWallet },
        { $inc: { availableTokens: TOKEN_REWARDS.BUYER_GIFT_AMOUNT } }
      )
    }

    if (results.artistReward && results.artistReward.success && results.artistReward.tokenAmount > 0) {
      await User.findOneAndUpdate(
        { walletAddress: artistWallet },
        { $inc: { availableTokens: results.artistReward.tokenAmount } }
      )
    }

    return successResponse(res, {
      buyerReward: results.buyerReward
        ? {
            success: results.buyerReward.success,
            tokenAmount: results.buyerReward.tokenAmount,
            signature: results.buyerReward.signature,
          }
        : null,
      artistReward: results.artistReward
        ? {
            success: results.artistReward.success,
            tokenAmount: results.artistReward.tokenAmount,
            signature: results.artistReward.signature,
          }
        : null,
      errors: results.errors,
    }, 'Token rewards sent successfully')
  } catch (err) {
    console.error('[TOKEN-REWARD] sendPurchaseReward error:', err.message)
    // Don't fail the whole request - rewards are supplementary
    return successResponse(res, {
      buyerReward: null,
      artistReward: null,
      errors: [err.message],
    }, 'Token rewards failed but purchase was successful')
  }
})

/**
 * @desc    Get on-chain $MAYBEART token balance for a wallet
 * @route   GET /api/tokens/chain-balance/:walletAddress
 * @access  Public
 */
const getChainTokenBalance = asyncHandler(async (req, res, next) => {
  const { walletAddress } = req.params

  if (!walletAddress) {
    return next(new ApiError('walletAddress is required', 400))
  }

  try {
    const balance = await getTokenBalanceForWallet(walletAddress)
    return successResponse(res, {
      walletAddress,
      tokenBalance: balance,
      symbol: '$MAYBEART',
    })
  } catch (err) {
    return successResponse(res, {
      walletAddress,
      tokenBalance: 0,
      symbol: '$MAYBEART',
      error: err.message,
    })
  }
})

/**
 * @desc    Get token reward config (public)
 * @route   GET /api/tokens/reward-config
 * @access  Public
 */
const getRewardConfig = asyncHandler(async (req, res) => {
  return successResponse(res, {
    buyerGiftAmount: TOKEN_REWARDS.BUYER_GIFT_AMOUNT,
    artistRewardPercent: TOKEN_REWARDS.ARTIST_REWARD_PERCENT,
    tokenPriceSol: TOKEN_REWARDS.TOKEN_PRICE_SOL,
    tokenSymbol: '$MAYBEART',
  })
})

module.exports = {
  getTokenPrice,
  calculatePurchase,
  initiatePurchase,
  completePurchase,
  getMyBalance,
  getMyPurchaseHistory,
  getPurchaseById,
  cancelPurchase,
  getTokenStats,
  sendPurchaseReward,
  getChainTokenBalance,
  getRewardConfig,
}
