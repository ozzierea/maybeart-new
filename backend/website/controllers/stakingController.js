const { Stake, StakeHistory, STAKE_STATUS, STAKE_ACTION } = require('../models/Stake')
const User = require('../models/User')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination } = require('../../utils/helpers')
const { STAKING } = require('../../utils/constants')
const { getTokenBalanceForWallet } = require('../../services/tokenRewardService')

/**
 * Sync user's availableTokens with on-chain balance if DB is behind.
 * On-chain balance = actual tokens in wallet (not staked on-chain).
 * DB stakedTokens are tracked separately (staking is DB-only).
 * Available = on-chain balance (tokens in wallet that can be staked).
 */
const syncOnChainBalance = async (user) => {
  if (!user.walletAddress) return false
  try {
    const onChainBalance = await getTokenBalanceForWallet(user.walletAddress)
    // On-chain balance represents tokens actually in the wallet
    // If on-chain > DB available, the DB is out of sync
    if (onChainBalance > user.availableTokens) {
      user.availableTokens = onChainBalance
      await user.save()
      return true
    }
  } catch (err) {
    console.warn('[STAKING] Failed to sync on-chain balance:', err.message)
  }
  return false
}

/**
 * @desc    Stake tokens
 * @route   POST /api/staking/stake
 * @access  Private
 */
const stakeTokens = asyncHandler(async (req, res, next) => {
  const { amount } = req.body
  const stakeAmount = parseInt(amount)

  // Validate minimum stake
  if (stakeAmount < STAKING.MIN_STAKE) {
    return next(new ApiError(`Minimum stake is ${STAKING.MIN_STAKE} tokens`, 400))
  }

  // Get user
  const user = await User.findById(req.user.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  // Sync on-chain balance before checking (DB may be behind)
  await syncOnChainBalance(user)

  // Check if user has enough available tokens
  if (user.availableTokens < stakeAmount) {
    return next(new ApiError('Insufficient available tokens', 400))
  }

  // Create stake record
  const stake = await Stake.create({
    user: req.user.id,
    amount: stakeAmount,
    status: STAKE_STATUS.ACTIVE,
    stakedAt: new Date(),
  })

  // Update user balances
  user.availableTokens -= stakeAmount
  user.stakedTokens += stakeAmount

  // Calculate new voting power
  user.calculateVotingPower()

  await user.save()

  // Create history record
  await StakeHistory.create({
    user: req.user.id,
    action: STAKE_ACTION.STAKE,
    amount: stakeAmount,
    balanceAfter: {
      available: user.availableTokens,
      staked: user.stakedTokens,
    },
    votingPowerAfter: user.votingPower,
  })

  return successResponse(res, {
    stake,
    balance: {
      available: user.availableTokens,
      staked: user.stakedTokens,
      total: user.totalTokens,
    },
    votingPower: user.votingPower,
  }, 'Tokens staked successfully', 201)
})

/**
 * @desc    Unstake tokens
 * @route   POST /api/staking/unstake
 * @access  Private
 */
const unstakeTokens = asyncHandler(async (req, res, next) => {
  const { amount } = req.body
  const unstakeAmount = parseInt(amount)

  if (unstakeAmount < 1) {
    return next(new ApiError('Amount must be at least 1', 400))
  }

  // Get user
  const user = await User.findById(req.user.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  // Check if user has enough staked tokens
  if (user.stakedTokens < unstakeAmount) {
    return next(new ApiError('Insufficient staked tokens', 400))
  }

  // Find active stakes and unstake from oldest first (FIFO)
  let remainingToUnstake = unstakeAmount
  const activeStakes = await Stake.find({
    user: req.user.id,
    status: STAKE_STATUS.ACTIVE,
  }).sort({ stakedAt: 1 })

  for (const stake of activeStakes) {
    if (remainingToUnstake <= 0) break

    if (stake.amount <= remainingToUnstake) {
      // Fully unstake this record
      stake.status = STAKE_STATUS.UNSTAKED
      stake.unstakedAt = new Date()
      remainingToUnstake -= stake.amount
    } else {
      // Partially unstake - reduce amount
      stake.amount -= remainingToUnstake
      remainingToUnstake = 0
    }

    await stake.save()
  }

  // Update user balances
  user.stakedTokens -= unstakeAmount
  user.availableTokens += unstakeAmount

  // Recalculate voting power
  user.calculateVotingPower()

  await user.save()

  // Create history record
  await StakeHistory.create({
    user: req.user.id,
    action: STAKE_ACTION.UNSTAKE,
    amount: unstakeAmount,
    balanceAfter: {
      available: user.availableTokens,
      staked: user.stakedTokens,
    },
    votingPowerAfter: user.votingPower,
  })

  return successResponse(res, {
    balance: {
      available: user.availableTokens,
      staked: user.stakedTokens,
      total: user.totalTokens,
    },
    votingPower: user.votingPower,
  }, 'Tokens unstaked successfully')
})

/**
 * @desc    Get my staking info
 * @route   GET /api/staking/me
 * @access  Private
 */
const getMyStakingInfo = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  // Sync on-chain balance to ensure DB is up to date
  await syncOnChainBalance(user)

  // Get active stakes
  const activeStakes = await Stake.getUserActiveStakes(req.user.id)

  return successResponse(res, {
    balance: {
      available: user.availableTokens,
      staked: user.stakedTokens,
      total: user.totalTokens,
    },
    votingPower: user.votingPower,
    canVote: user.votingPower >= 1,
    stakingRequirements: {
      minStake: STAKING.MIN_STAKE,
      votesThreshold: STAKING.VOTES_THRESHOLD,
      maxVotesPerWallet: STAKING.MAX_VOTES_PER_WALLET,
    },
    activeStakes: activeStakes.length,
    stakes: activeStakes,
  })
})

/**
 * @desc    Get my staking history
 * @route   GET /api/staking/history
 * @access  Private
 */
const getMyStakingHistory = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, action } = req.query

  const filter = { user: req.user.id }

  if (action && Object.values(STAKE_ACTION).includes(action)) {
    filter.action = action
  }

  const total = await StakeHistory.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const history = await StakeHistory.find(filter)
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, history, pagination, 'Staking history retrieved')
})

/**
 * @desc    Get staking stats (public)
 * @route   GET /api/staking/stats
 * @access  Public
 */
const getStakingStats = asyncHandler(async (req, res, next) => {
  // Total staked tokens across all users
  const totalStakedResult = await User.aggregate([
    { $group: { _id: null, totalStaked: { $sum: '$stakedTokens' } } },
  ])

  // Number of stakers
  const stakersCount = await User.countDocuments({ stakedTokens: { $gt: 0 } })

  // Number of users with voting power
  const votersCount = await User.countDocuments({ votingPower: { $gte: 1 } })

  return successResponse(res, {
    totalStaked: totalStakedResult.length > 0 ? totalStakedResult[0].totalStaked : 0,
    totalStakers: stakersCount,
    totalVoters: votersCount,
    stakingRequirements: {
      minStake: STAKING.MIN_STAKE,
      votesThreshold: STAKING.VOTES_THRESHOLD,
      maxVotesPerWallet: STAKING.MAX_VOTES_PER_WALLET,
    },
  })
})

/**
 * @desc    Get user's staking info (public)
 * @route   GET /api/staking/user/:userId
 * @access  Public
 */
const getUserStakingInfo = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.userId)
    .select('stakedTokens votingPower displayName walletAddress')

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  return successResponse(res, {
    user: {
      id: user._id,
      displayName: user.displayName,
      walletAddress: user.walletAddress,
    },
    stakedTokens: user.stakedTokens,
    votingPower: user.votingPower,
    canVote: user.votingPower >= 1,
  })
})

module.exports = {
  stakeTokens,
  unstakeTokens,
  getMyStakingInfo,
  getMyStakingHistory,
  getStakingStats,
  getUserStakingInfo,
}
