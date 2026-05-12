const User = require('../models/User')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse } = require('../../utils/helpers')
const { deleteFile } = require('../../utils/helpers')
const path = require('path')

/**
 * @desc    Get current user's profile (from JWT token)
 * @route   GET /api/users/profile
 * @access  Private
 */
const getMyProfile = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  return successResponse(res, {
    id: user._id,
    walletAddress: user.walletAddress,
    displayName: user.displayName,
    email: user.email,
    bio: user.bio,
    avatar: user.avatar,
    socialLinks: user.socialLinks,
    role: user.role,
    isVerified: user.isVerified,
    stats: user.stats,
    createdAt: user.createdAt,
  })
})

/**
 * @desc    Get user profile by ID
 * @route   GET /api/users/:id
 * @access  Public
 */
const getProfile = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id).select(
    '-votedInRounds -email'
  )

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  if (!user.isActive) {
    return next(new ApiError('User account is not active', 404))
  }

  return successResponse(res, {
    id: user._id,
    walletAddress: user.walletAddress,
    displayName: user.displayName,
    bio: user.bio,
    avatar: user.avatar,
    socialLinks: user.socialLinks,
    role: user.role,
    isVerified: user.isVerified,
    stats: user.stats,
    createdAt: user.createdAt,
  })
})

/**
 * @desc    Get user profile by wallet address
 * @route   GET /api/users/wallet/:walletAddress
 * @access  Public
 */
const getProfileByWallet = asyncHandler(async (req, res, next) => {
  const { walletAddress } = req.params
  // Preserve original case - Solana addresses are case-sensitive base58
  const normalizedWallet = walletAddress.trim()

  // Case-insensitive lookup to support both old lowercase and new correct-case records
  const user = await User.findOne({ walletAddress: new RegExp(`^${normalizedWallet}$`, 'i') }).select(
    '-votedInRounds -email'
  )

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  if (!user.isActive) {
    return next(new ApiError('User account is not active', 404))
  }

  return successResponse(res, {
    id: user._id,
    walletAddress: user.walletAddress,
    displayName: user.displayName,
    bio: user.bio,
    avatar: user.avatar,
    socialLinks: user.socialLinks,
    role: user.role,
    isVerified: user.isVerified,
    stats: user.stats,
    createdAt: user.createdAt,
  })
})

/**
 * @desc    Update user profile
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateProfile = asyncHandler(async (req, res, next) => {
  const { displayName, email, bio, twitter, instagram, discord } = req.body

  const user = await User.findById(req.user.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  // Update fields if provided
  if (displayName !== undefined) user.displayName = displayName.trim()
  if (email !== undefined) user.email = email.trim().toLowerCase()
  if (bio !== undefined) user.bio = bio.trim()

  // Update social links
  if (twitter !== undefined) user.socialLinks.twitter = twitter.trim()
  if (instagram !== undefined) user.socialLinks.instagram = instagram.trim()
  if (discord !== undefined) user.socialLinks.discord = discord.trim()

  await user.save()

  return successResponse(res, {
    id: user._id,
    walletAddress: user.walletAddress,
    displayName: user.displayName,
    email: user.email,
    bio: user.bio,
    avatar: user.avatar,
    socialLinks: user.socialLinks,
    role: user.role,
    isVerified: user.isVerified,
  }, 'Profile updated successfully')
})

/**
 * @desc    Upload/Update user avatar
 * @route   POST /api/users/avatar
 * @access  Private
 */
const uploadAvatar = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new ApiError('Please upload an image', 400))
  }

  const user = await User.findById(req.user.id)

  if (!user) {
    // Delete uploaded file if user not found
    deleteFile(req.file.path)
    return next(new ApiError('User not found', 404))
  }

  // Delete old avatar if exists
  if (user.avatar) {
    const oldAvatarPath = user.avatar.replace('/uploads/', 'uploads/')
    deleteFile(oldAvatarPath)
  }

  // Set new avatar path
  user.avatar = `/uploads/avatars/${req.file.filename}`
  await user.save()

  return successResponse(res, {
    avatar: user.avatar,
  }, 'Avatar uploaded successfully')
})

/**
 * @desc    Delete user avatar
 * @route   DELETE /api/users/avatar
 * @access  Private
 */
const deleteAvatar = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  if (!user.avatar) {
    return next(new ApiError('No avatar to delete', 400))
  }

  // Delete avatar file
  const avatarPath = user.avatar.replace('/uploads/', 'uploads/')
  deleteFile(avatarPath)

  // Clear avatar field
  user.avatar = ''
  await user.save()

  return successResponse(res, null, 'Avatar deleted successfully')
})

/**
 * @desc    Update user role (become artist)
 * @route   PUT /api/users/role
 * @access  Private
 */
const updateRole = asyncHandler(async (req, res, next) => {
  const { role } = req.body
  const allowedRoles = ['user', 'artist']

  if (!role || !allowedRoles.includes(role)) {
    return next(new ApiError('Invalid role. Allowed: user, artist', 400))
  }

  const user = await User.findById(req.user.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  user.role = role
  await user.save()

  return successResponse(res, {
    role: user.role,
  }, `Role updated to ${role}`)
})

/**
 * @desc    Delete user account permanently
 * @route   DELETE /api/users/account
 * @access  Private
 */
const deactivateAccount = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  // Delete avatar if exists
  if (user.avatar) {
    const avatarPath = user.avatar.replace('/uploads/', 'uploads/')
    deleteFile(avatarPath)
  }

  // Delete user's NFTs (optional - soft delete them)
  const NFT = require('../models/NFT')
  await NFT.updateMany(
    { creator: req.user.id },
    { isActive: false, isListed: false }
  )

  // Permanently delete the user from database
  await User.findByIdAndDelete(req.user.id)

  // Clear cookie
  res.cookie('token', 'none', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  })

  return successResponse(res, null, 'Account deleted successfully')
})

/**
 * @desc    Get all users with optional role filter
 * @route   GET /api/users
 * @access  Public
 */
const getAllUsers = asyncHandler(async (req, res, next) => {
  const { role, page = 1, limit = 20 } = req.query

  const filter = { isActive: true }

  if (role) {
    filter.role = role
  }

  const total = await User.countDocuments(filter)
  const skip = (parseInt(page) - 1) * parseInt(limit)

  const users = await User.find(filter)
    .select('displayName walletAddress avatar role bio isVerified stats createdAt')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit))

  return successResponse(res, {
    users,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / parseInt(limit)),
    },
  })
})

module.exports = {
  getMyProfile,
  getProfile,
  getProfileByWallet,
  getAllUsers,
  updateProfile,
  uploadAvatar,
  deleteAvatar,
  updateRole,
  deactivateAccount,
}
