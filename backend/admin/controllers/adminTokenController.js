const TokenPurchase = require('../../website/models/TokenPurchase')
const { PURCHASE_STATUS } = require('../../website/models/TokenPurchase')
const { Stake, StakeHistory } = require('../../website/models/Stake')
const User = require('../../website/models/User')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination } = require('../../utils/helpers')

// ============================
// TOKEN PURCHASE MANAGEMENT
// ============================

/**
 * @desc    Get all token purchases
 * @route   GET /api/admin/tokens/purchases
 * @access  Private (Admin)
 */
const getAllPurchases = asyncHandler(async (req, res, next) => {
  const {
    page = 1,
    limit = 20,
    status,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = req.query

  const filter = {}
  if (status) filter.status = status

  const total = await TokenPurchase.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const sort = {}
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1

  const purchases = await TokenPurchase.find(filter)
    .populate('user', 'displayName walletAddress')
    .sort(sort)
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, purchases, pagination, 'Purchases retrieved')
})

/**
 * @desc    Get purchase by ID
 * @route   GET /api/admin/tokens/purchases/:id
 * @access  Private (Admin)
 */
const getPurchaseById = asyncHandler(async (req, res, next) => {
  const purchase = await TokenPurchase.findById(req.params.id)
    .populate('user', 'displayName walletAddress email avatar')

  if (!purchase) {
    return next(new ApiError('Purchase not found', 404))
  }

  return successResponse(res, purchase)
})

/**
 * @desc    Update purchase status (admin manual approval/rejection)
 * @route   PATCH /api/admin/tokens/purchases/:id/status
 * @access  Private (Admin)
 */
const updatePurchaseStatus = asyncHandler(async (req, res, next) => {
  const { status, adminNotes } = req.body

  const purchase = await TokenPurchase.findById(req.params.id)

  if (!purchase) {
    return next(new ApiError('Purchase not found', 404))
  }

  purchase.status = status

  if (status === PURCHASE_STATUS.COMPLETED) {
    purchase.completedAt = new Date()

    // Add tokens to user balance
    await User.findByIdAndUpdate(purchase.user, {
      $inc: { availableTokens: purchase.tokenAmount },
    })
  }

  if (status === PURCHASE_STATUS.FAILED) {
    purchase.failedReason = adminNotes || 'Rejected by admin'
  }

  await purchase.save()

  return successResponse(res, {
    id: purchase._id,
    status: purchase.status,
  }, `Purchase ${status}`)
})

/**
 * @desc    Get token stats overview
 * @route   GET /api/admin/tokens/stats
 * @access  Private (Admin)
 */
const getTokenStats = asyncHandler(async (req, res, next) => {
  const [
    totalPurchases,
    completedPurchases,
    pendingPurchases,
    totalTokensSold,
    totalRevenue,
    recentPurchases,
  ] = await Promise.all([
    TokenPurchase.countDocuments(),
    TokenPurchase.countDocuments({ status: PURCHASE_STATUS.COMPLETED }),
    TokenPurchase.countDocuments({ status: PURCHASE_STATUS.PENDING }),
    TokenPurchase.aggregate([
      { $match: { status: PURCHASE_STATUS.COMPLETED } },
      { $group: { _id: null, total: { $sum: '$tokenAmount' } } },
    ]),
    TokenPurchase.aggregate([
      { $match: { status: PURCHASE_STATUS.COMPLETED } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    TokenPurchase.find()
      .populate('user', 'displayName walletAddress')
      .sort({ createdAt: -1 })
      .limit(5),
  ])

  return successResponse(res, {
    totalPurchases,
    completedPurchases,
    pendingPurchases,
    totalTokensSold: totalTokensSold[0]?.total || 0,
    totalRevenue: totalRevenue[0]?.total || 0,
    recentPurchases,
  }, 'Token stats retrieved')
})

// ============================
// STAKING MANAGEMENT
// ============================

/**
 * @desc    Get all stakers
 * @route   GET /api/admin/tokens/staking
 * @access  Private (Admin)
 */
const getAllStakers = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, sortBy = 'stakedAmount', sortOrder = 'desc' } = req.query

  const total = await Stake.countDocuments()
  const pagination = getPagination(page, limit, total)

  const sort = {}
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1

  const stakers = await Stake.find()
    .populate('user', 'displayName walletAddress avatar votingPower')
    .sort(sort)
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, stakers, pagination, 'Stakers retrieved')
})

/**
 * @desc    Get staking stats
 * @route   GET /api/admin/tokens/staking/stats
 * @access  Private (Admin)
 */
const getStakingStats = asyncHandler(async (req, res, next) => {
  const [
    totalStakers,
    totalStaked,
    stakingHistory,
  ] = await Promise.all([
    Stake.countDocuments(),
    Stake.aggregate([
      { $group: { _id: null, total: { $sum: '$stakedAmount' } } },
    ]),
    StakeHistory.aggregate([
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
        },
      },
    ]),
  ])

  return successResponse(res, {
    totalStakers,
    totalStaked: totalStaked[0]?.total || 0,
    actionBreakdown: stakingHistory,
  }, 'Staking stats retrieved')
})

/**
 * @desc    Get staking history
 * @route   GET /api/admin/tokens/staking/history
 * @access  Private (Admin)
 */
const getStakingHistory = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50 } = req.query

  const total = await StakeHistory.countDocuments()
  const pagination = getPagination(page, limit, total)

  const history = await StakeHistory.find()
    .populate('user', 'displayName walletAddress')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, history, pagination, 'Staking history retrieved')
})

module.exports = {
  // Token Purchases
  getAllPurchases,
  getPurchaseById,
  updatePurchaseStatus,
  getTokenStats,
  // Staking
  getAllStakers,
  getStakingStats,
  getStakingHistory,
}
