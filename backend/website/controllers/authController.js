const User = require('../models/User')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { generateToken, sendTokenResponse } = require('../../middleware/auth')
const { successResponse } = require('../../utils/helpers')

/**
 * @desc    Login or Register with wallet address
 * @route   POST /api/auth/wallet
 * @access  Public
 */
const walletLogin = asyncHandler(async (req, res, next) => {
  const { walletAddress } = req.body

  if (!walletAddress) {
    return next(new ApiError('Wallet address is required', 400))
  }

  // Normalize wallet address (preserve original case - Solana addresses are case-sensitive base58)
  const normalizedWallet = walletAddress.trim()

  // Find user by exact wallet address first
  let user = await User.findOne({ walletAddress: normalizedWallet })
  let isNewUser = false

  if (!user) {
    // Check for legacy lowercase wallet (self-heal old records)
    user = await User.findOne({ walletAddress: new RegExp(`^${normalizedWallet}$`, 'i') })
    if (user) {
      // Fix the stored wallet address to correct case
      console.log(`[AUTH] Self-healing wallet address: ${user.walletAddress} → ${normalizedWallet}`)
      user.walletAddress = normalizedWallet
      await user.save()
    } else {
      // Create new user with correct case wallet
      user = await User.create({
        walletAddress: normalizedWallet,
      })
      isNewUser = true
    }
  }

  // Check if user is banned
  if (user.isBanned) {
    return res.status(403).json({
      success: false,
      banned: true,
      message: 'You are banned',
      reason: user.banReason || 'Banned by admin',
    })
  }

  // Check if user account is deactivated
  if (!user.isActive) {
    return res.status(403).json({
      success: false,
      banned: true,
      message: 'Your account has been deactivated',
    })
  }

  // Update last login
  user.lastLoginAt = new Date()
  await user.save()

  // Generate JWT token
  const token = generateToken({
    id: user._id,
    walletAddress: user.walletAddress,
    role: user.role,
  })

  // Send response with token in cookie
  sendTokenResponse(res, token, {
    id: user._id,
    walletAddress: user.walletAddress,
    displayName: user.displayName,
    email: user.email,
    bio: user.bio,
    avatar: user.avatar,
    socialLinks: user.socialLinks,
    role: user.role,
    availableTokens: user.availableTokens,
    stakedTokens: user.stakedTokens,
    votingPower: user.votingPower,
    isVerified: user.isVerified,
    stats: user.stats,
    isNewUser,
  }, isNewUser ? 201 : 200)
})

/**
 * @desc    Get current logged in user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id).select('-votedInRounds')

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  if (!user.isActive) {
    return next(new ApiError('Account is deactivated', 403))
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
    availableTokens: user.availableTokens,
    stakedTokens: user.stakedTokens,
    votingPower: user.votingPower,
    totalTokens: user.totalTokens,
    isVerified: user.isVerified,
    stats: user.stats,
    createdAt: user.createdAt,
  })
})

/**
 * @desc    Logout user / clear cookie
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logout = asyncHandler(async (req, res, next) => {
  res.cookie('token', 'none', {
    expires: new Date(Date.now() + 10 * 1000), // 10 seconds
    httpOnly: true,
  })

  return successResponse(res, null, 'Logged out successfully')
})

/**
 * @desc    Check if wallet is registered
 * @route   GET /api/auth/check/:walletAddress
 * @access  Public
 */
const checkWallet = asyncHandler(async (req, res, next) => {
  const { walletAddress } = req.params

  if (!walletAddress) {
    return next(new ApiError('Wallet address is required', 400))
  }

  // Preserve original case - Solana addresses are case-sensitive base58
  const normalizedWallet = walletAddress.trim()
  // Case-insensitive lookup to support both old lowercase and new correct-case records
  const user = await User.findOne({ walletAddress: new RegExp(`^${normalizedWallet}$`, 'i') }).select(
    'walletAddress displayName avatar isVerified'
  )

  return successResponse(res, {
    exists: !!user,
    user: user
      ? {
          displayName: user.displayName,
          avatar: user.avatar,
          isVerified: user.isVerified,
        }
      : null,
  })
})

module.exports = {
  walletLogin,
  getMe,
  logout,
  checkWallet,
}
