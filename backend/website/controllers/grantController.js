const { GrantRound, GrantApplication, ROUND_STATUS, APPLICATION_STATUS } = require('../models/Grant')
const User = require('../models/User')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination } = require('../../utils/helpers')
const { STAKING } = require('../../utils/constants')

// ============================
// GRANT ROUNDS
// ============================

/**
 * @desc    Get all grant rounds
 * @route   GET /api/grants/rounds
 * @access  Public
 */
const getAllRounds = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 10, status } = req.query

  const filter = {}

  if (status && Object.values(ROUND_STATUS).includes(status)) {
    filter.status = status
  }

  const total = await GrantRound.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const rounds = await GrantRound.find(filter)
    .populate('winner')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, rounds, pagination, 'Grant rounds retrieved')
})

/**
 * @desc    Get active grant round
 * @route   GET /api/grants/rounds/active
 * @access  Public
 */
const getActiveRound = asyncHandler(async (req, res, next) => {
  // First try active/voting (most recent), then fall back to most recent completed round
  let round = await GrantRound.findOne({
    status: { $in: [ROUND_STATUS.ACTIVE, ROUND_STATUS.VOTING] },
  }).sort({ createdAt: -1 }).populate('winner')

  if (!round) {
    round = await GrantRound.findOne({
      status: ROUND_STATUS.COMPLETED,
    }).sort({ updatedAt: -1 }).populate('winner')
  }

  if (!round) {
    return successResponse(res, null, 'No active grant round')
  }

  return successResponse(res, round)
})

/**
 * @desc    Get grant round by ID
 * @route   GET /api/grants/rounds/:id
 * @access  Public
 */
const getRoundById = asyncHandler(async (req, res, next) => {
  const round = await GrantRound.findById(req.params.id)
    .populate('winner')
    .populate('createdBy', 'displayName')

  if (!round) {
    return next(new ApiError('Grant round not found', 404))
  }

  return successResponse(res, round)
})

// ============================
// GRANT APPLICATIONS
// ============================

/**
 * @desc    Apply for grant
 * @route   POST /api/grants/apply
 * @access  Private (Artists only)
 */
const applyForGrant = asyncHandler(async (req, res, next) => {
  const { roundId, title, description, fundingPurpose, portfolioLinks, socialLinks } = req.body

  // Check if user is an artist
  if (req.user.role !== 'artist') {
    return next(new ApiError('Only artists can apply for grants', 403))
  }

  // Get the round
  const round = await GrantRound.findById(roundId)

  if (!round) {
    return next(new ApiError('Grant round not found', 404))
  }

  // Check if applications are open
  const now = new Date()
  if (round.status !== ROUND_STATUS.ACTIVE) {
    return next(new ApiError('This grant round is not accepting applications', 400))
  }

  if (now < round.applicationStartDate || now > round.applicationEndDate) {
    return next(new ApiError('Application period has ended', 400))
  }

  // Check if user already applied to this round
  const existingApplication = await GrantApplication.findOne({
    round: roundId,
    applicant: req.user.id,
  })

  if (existingApplication) {
    return next(new ApiError('You have already applied to this round', 400))
  }

  // Create application
  const application = await GrantApplication.create({
    round: roundId,
    applicant: req.user.id,
    title: title.trim(),
    description: description.trim(),
    fundingPurpose: fundingPurpose.trim(),
    portfolioLinks: portfolioLinks || [],
    socialLinks: socialLinks || {},
    status: APPLICATION_STATUS.PENDING,
  })

  // Update round stats
  round.totalApplications += 1
  await round.save()

  // Populate for response
  await application.populate('applicant', 'displayName walletAddress avatar')

  return successResponse(res, application, 'Application submitted successfully', 201)
})

/**
 * @desc    Get applications for a round
 * @route   GET /api/grants/rounds/:roundId/applications
 * @access  Public
 */
const getRoundApplications = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status } = req.query

  const filter = { round: req.params.roundId }

  // Show approved + winner applications to public (pending/rejected need admin review)
  if (status && Object.values(APPLICATION_STATUS).includes(status)) {
    filter.status = status
  } else {
    filter.status = { $in: [APPLICATION_STATUS.APPROVED, APPLICATION_STATUS.WINNER] }
  }

  const total = await GrantApplication.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const applications = await GrantApplication.find(filter)
    .populate('applicant', 'displayName walletAddress avatar isVerified')
    .sort({ votes: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, applications, pagination, 'Applications retrieved')
})

/**
 * @desc    Get my applications
 * @route   GET /api/grants/my-applications
 * @access  Private
 */
const getMyApplications = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20 } = req.query

  const filter = { applicant: req.user.id }

  const total = await GrantApplication.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const applications = await GrantApplication.find(filter)
    .populate('round', 'title status votingEndDate fundingAmount')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, applications, pagination, 'Your applications retrieved')
})

/**
 * @desc    Get application by ID
 * @route   GET /api/grants/applications/:id
 * @access  Public
 */
const getApplicationById = asyncHandler(async (req, res, next) => {
  const application = await GrantApplication.findById(req.params.id)
    .populate('applicant', 'displayName walletAddress avatar bio isVerified')
    .populate('round', 'title status votingStartDate votingEndDate fundingAmount')

  if (!application) {
    return next(new ApiError('Application not found', 404))
  }

  return successResponse(res, application)
})

// ============================
// VOTING
// ============================

/**
 * @desc    Vote for an application
 * @route   POST /api/grants/applications/:id/vote
 * @access  Private (requires voting power)
 */
const voteForApplication = asyncHandler(async (req, res, next) => {
  const applicationId = req.params.id

  // Get user with voting power
  const user = await User.findById(req.user.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  // Check if user has voting power
  if (user.votingPower < 1) {
    return next(new ApiError(`You need at least ${STAKING.VOTES_THRESHOLD} staked tokens to vote`, 403))
  }

  // Get application
  const application = await GrantApplication.findById(applicationId)
    .populate('round')

  if (!application) {
    return next(new ApiError('Application not found', 404))
  }

  // Check if application is approved
  if (application.status !== APPLICATION_STATUS.APPROVED) {
    return next(new ApiError('This application is not available for voting', 400))
  }

  // Check if voting is open for this round (status is the source of truth)
  const round = application.round
  const now = new Date()

  if (round.status !== ROUND_STATUS.VOTING) {
    return next(new ApiError('Voting is not open for this round', 400))
  }

  // Check if user already voted in this round
  if (user.hasVotedInRound(round._id)) {
    return next(new ApiError('You have already voted in this round', 400))
  }

  // Check if user already voted for this application (double check)
  if (application.voters.includes(req.user.id)) {
    return next(new ApiError('You have already voted for this application', 400))
  }

  // Add vote
  application.votes += 1
  application.voters.push(req.user.id)
  await application.save()

  // Update user's voted rounds
  user.votedInRounds.push({
    roundId: round._id,
    applicantId: applicationId,
    votedAt: now,
  })
  await user.save()

  // Update round stats
  await GrantRound.findByIdAndUpdate(round._id, {
    $inc: { totalVotes: 1 },
  })

  return successResponse(res, {
    applicationId,
    votes: application.votes,
  }, 'Vote submitted successfully')
})

/**
 * @desc    Check if user has voted in a round
 * @route   GET /api/grants/rounds/:roundId/my-vote
 * @access  Private
 */
const getMyVoteInRound = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id)

  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  const vote = user.votedInRounds.find(
    (v) => v.roundId.toString() === req.params.roundId
  )

  if (!vote) {
    return successResponse(res, {
      hasVoted: false,
      votedFor: null,
    })
  }

  // Get the application they voted for
  const application = await GrantApplication.findById(vote.applicantId)
    .select('title applicant')
    .populate('applicant', 'displayName')

  return successResponse(res, {
    hasVoted: true,
    votedFor: application,
    votedAt: vote.votedAt,
  })
})

/**
 * @desc    Get top voted applications in a round
 * @route   GET /api/grants/rounds/:roundId/leaderboard
 * @access  Public
 */
const getRoundLeaderboard = asyncHandler(async (req, res, next) => {
  const { limit = 10 } = req.query

  const applications = await GrantApplication.getTopApplications(
    req.params.roundId,
    parseInt(limit)
  )

  return successResponse(res, applications)
})

module.exports = {
  // Rounds
  getAllRounds,
  getActiveRound,
  getRoundById,
  // Applications
  applyForGrant,
  getRoundApplications,
  getMyApplications,
  getApplicationById,
  // Voting
  voteForApplication,
  getMyVoteInRound,
  getRoundLeaderboard,
}
