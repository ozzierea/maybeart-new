const User = require('../../website/models/User')
const NFT = require('../../website/models/NFT')
const { Order } = require('../../website/models/Order')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination } = require('../../utils/helpers')

/**
 * @desc    Get all users with filters
 * @route   GET /api/admin/users
 * @access  Private (Admin)
 */
const getAllUsers = asyncHandler(async (req, res, next) => {
  const {
    page = 1,
    limit = 20,
    search,
    role,
    isVerified,
    isBanned,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = req.query

  const filter = {}

  // Search by name, email, wallet
  if (search) {
    filter.$or = [
      { displayName: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { walletAddress: { $regex: search, $options: 'i' } },
    ]
  }

  if (role) filter.role = role
  if (isVerified !== undefined) filter.isVerified = isVerified === 'true'
  if (isBanned !== undefined) filter.isBanned = isBanned === 'true'

  const total = await User.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const sort = {}
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1

  const users = await User.find(filter)
    .select('-votedInRounds')
    .sort(sort)
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, users, pagination, 'Users retrieved')
})

/**
 * @desc    Get user by ID (detailed)
 * @route   GET /api/admin/users/:id
 * @access  Private (Admin)
 */
const getUserById = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  // Get user's stats
  const [nftCount, orderCount, totalSpent] = await Promise.all([
    NFT.countDocuments({ creator: user._id }),
    Order.countDocuments({ buyer: user._id }),
    Order.aggregate([
      { $match: { buyer: user._id, status: { $in: ['delivered', 'shipped'] } } },
      { $group: { _id: null, total: { $sum: '$price' } } },
    ]),
  ])

  const userData = user.toObject()
  userData.detailedStats = {
    nftsCreated: nftCount,
    ordersPlaced: orderCount,
    totalSpent: totalSpent[0]?.total || 0,
  }

  return successResponse(res, userData)
})

/**
 * @desc    Ban/Unban user
 * @route   PATCH /api/admin/users/:id/ban
 * @access  Private (Admin)
 */
const toggleBanUser = asyncHandler(async (req, res, next) => {
  const { reason } = req.body

  const user = await User.findById(req.params.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  user.isBanned = !user.isBanned
  user.isActive = !user.isBanned
  user.banReason = user.isBanned ? (reason || 'Banned by admin') : ''

  await user.save()

  return successResponse(res, {
    id: user._id,
    displayName: user.displayName,
    isBanned: user.isBanned,
    isActive: user.isActive,
    banReason: user.banReason,
  }, `User ${user.isBanned ? 'banned' : 'unbanned'} successfully`)
})

/**
 * @desc    Verify/Unverify artist
 * @route   PATCH /api/admin/users/:id/verify
 * @access  Private (Admin)
 */
const toggleVerifyUser = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  user.isVerified = !user.isVerified

  await user.save()

  return successResponse(res, {
    id: user._id,
    displayName: user.displayName,
    isVerified: user.isVerified,
  }, `User ${user.isVerified ? 'verified' : 'unverified'} successfully`)
})

/**
 * @desc    Change user role
 * @route   PATCH /api/admin/users/:id/role
 * @access  Private (Admin)
 */
const changeUserRole = asyncHandler(async (req, res, next) => {
  const { role } = req.body

  const user = await User.findById(req.params.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  user.role = role
  await user.save()

  return successResponse(res, {
    id: user._id,
    displayName: user.displayName,
    role: user.role,
  }, `User role changed to ${role}`)
})

/**
 * @desc    Delete user (soft delete - deactivate)
 * @route   DELETE /api/admin/users/:id
 * @access  Private (Admin/Super Admin)
 */
const deleteUser = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  user.isActive = false
  user.isBanned = true
  user.banReason = 'Account deleted by admin'
  await user.save()

  return successResponse(res, null, 'User deleted successfully')
})

/**
 * @desc    Get user's NFTs
 * @route   GET /api/admin/users/:id/nfts
 * @access  Private (Admin)
 */
const getUserNFTs = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20 } = req.query

  const filter = { creator: req.params.id }

  const total = await NFT.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const nfts = await NFT.find(filter)
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, nfts, pagination, 'User NFTs retrieved')
})

/**
 * @desc    Get user's orders
 * @route   GET /api/admin/users/:id/orders
 * @access  Private (Admin)
 */
const getUserOrders = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20 } = req.query

  const filter = {
    $or: [{ buyer: req.params.id }, { seller: req.params.id }],
  }

  const total = await Order.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const orders = await Order.find(filter)
    .populate('nft', 'title image')
    .populate('buyer', 'displayName')
    .populate('seller', 'displayName')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, orders, pagination, 'User orders retrieved')
})

module.exports = {
  getAllUsers,
  getUserById,
  toggleBanUser,
  toggleVerifyUser,
  changeUserRole,
  deleteUser,
  getUserNFTs,
  getUserOrders,
}
