const { GrantRound, GrantApplication, ROUND_STATUS, APPLICATION_STATUS } = require('../../website/models/Grant')
const User = require('../../website/models/User')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination } = require('../../utils/helpers')
const { sendGrantPayout } = require('../../services/solanaService')

// ============================
// ROUND MANAGEMENT
// ============================

/**
 * @desc    Get all grant rounds
 * @route   GET /api/admin/grants/rounds
 * @access  Private (Admin)
 */
const getAllRounds = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status } = req.query

  const filter = {}
  if (status) filter.status = status

  const total = await GrantRound.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const rounds = await GrantRound.find(filter)
    .populate('winner', 'displayName walletAddress')
    .populate('createdBy', 'name')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, rounds, pagination, 'Grant rounds retrieved')
})

/**
 * @desc    Create new grant round
 * @route   POST /api/admin/grants/rounds
 * @access  Private (Admin)
 */
const createRound = asyncHandler(async (req, res, next) => {
  const {
    title,
    description,
    fundingAmount,
    applicationStartDate,
    applicationEndDate,
    votingStartDate,
    votingEndDate,
    status,
  } = req.body

  // Validate date order
  const appStart = new Date(applicationStartDate)
  const appEnd = new Date(applicationEndDate)
  const voteStart = new Date(votingStartDate)
  const voteEnd = new Date(votingEndDate)

  if (appEnd <= appStart) {
    return next(new ApiError('Application end date must be after start date', 400))
  }

  if (voteStart < appEnd) {
    return next(new ApiError('Voting must start after applications close', 400))
  }

  if (voteEnd <= voteStart) {
    return next(new ApiError('Voting end date must be after start date', 400))
  }

  // Allow admin to set initial status (default: upcoming)
  const validStatuses = Object.values(ROUND_STATUS)
  const initialStatus = status && validStatuses.includes(status) ? status : ROUND_STATUS.UPCOMING

  const round = await GrantRound.create({
    title: title.trim(),
    description: description.trim(),
    fundingAmount: parseFloat(fundingAmount),
    applicationStartDate: appStart,
    applicationEndDate: appEnd,
    votingStartDate: voteStart,
    votingEndDate: voteEnd,
    status: initialStatus,
    createdBy: req.admin.id,
  })

  return successResponse(res, round, 'Grant round created', 201)
})

/**
 * @desc    Update grant round
 * @route   PUT /api/admin/grants/rounds/:id
 * @access  Private (Admin)
 */
const updateRound = asyncHandler(async (req, res, next) => {
  const {
    title,
    description,
    fundingAmount,
    applicationStartDate,
    applicationEndDate,
    votingStartDate,
    votingEndDate,
    status,
  } = req.body

  const round = await GrantRound.findById(req.params.id)

  if (!round) {
    return next(new ApiError('Grant round not found', 404))
  }

  if (title) round.title = title.trim()
  if (description) round.description = description.trim()
  if (fundingAmount) round.fundingAmount = parseFloat(fundingAmount)
  if (applicationStartDate) round.applicationStartDate = new Date(applicationStartDate)
  if (applicationEndDate) round.applicationEndDate = new Date(applicationEndDate)
  if (votingStartDate) round.votingStartDate = new Date(votingStartDate)
  if (votingEndDate) round.votingEndDate = new Date(votingEndDate)
  if (status) round.status = status

  await round.save()

  return successResponse(res, round, 'Grant round updated')
})

/**
 * @desc    Delete grant round
 * @route   DELETE /api/admin/grants/rounds/:id
 * @access  Private (Admin/Super Admin)
 */
const deleteRound = asyncHandler(async (req, res, next) => {
  const round = await GrantRound.findById(req.params.id)

  if (!round) {
    return next(new ApiError('Grant round not found', 404))
  }

  // Only prevent deletion of active rounds with applications
  if (round.status === ROUND_STATUS.ACTIVE && round.totalApplications > 0) {
    return next(new ApiError('Cannot delete an active round with applications. Pause it first.', 400))
  }

  // Delete all applications in this round
  await GrantApplication.deleteMany({ round: round._id })

  await GrantRound.findByIdAndDelete(round._id)

  return successResponse(res, null, 'Grant round deleted')
})

// ============================
// APPLICATION MANAGEMENT
// ============================

/**
 * @desc    Get all applications with filters
 * @route   GET /api/admin/grants/applications
 * @access  Private (Admin)
 */
const getAllApplications = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, roundId } = req.query

  const filter = {}
  if (status) filter.status = status
  if (roundId) filter.round = roundId

  const total = await GrantApplication.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const applications = await GrantApplication.find(filter)
    .populate('applicant', 'displayName walletAddress avatar isVerified')
    .populate('round', 'title status fundingAmount')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, applications, pagination, 'Applications retrieved')
})

/**
 * @desc    Get application by ID (detailed)
 * @route   GET /api/admin/grants/applications/:id
 * @access  Private (Admin)
 */
const getApplicationById = asyncHandler(async (req, res, next) => {
  const application = await GrantApplication.findById(req.params.id)
    .populate('applicant', 'displayName walletAddress avatar email bio isVerified')
    .populate('round', 'title status fundingAmount votingStartDate votingEndDate')

  if (!application) {
    return next(new ApiError('Application not found', 404))
  }

  return successResponse(res, application)
})

/**
 * @desc    Approve/Reject application
 * @route   PATCH /api/admin/grants/applications/:id/status
 * @access  Private (Admin)
 */
const updateApplicationStatus = asyncHandler(async (req, res, next) => {
  const { status, rejectReason } = req.body

  const application = await GrantApplication.findById(req.params.id)

  if (!application) {
    return next(new ApiError('Application not found', 404))
  }

  if (![APPLICATION_STATUS.APPROVED, APPLICATION_STATUS.REJECTED].includes(status)) {
    return next(new ApiError('Status must be approved or rejected', 400))
  }

  application.status = status

  if (status === APPLICATION_STATUS.REJECTED) {
    application.rejectReason = rejectReason || 'Rejected by admin'
  }

  application.reviewedBy = req.admin.id
  application.reviewedAt = new Date()

  await application.save()

  return successResponse(res, {
    id: application._id,
    title: application.title,
    status: application.status,
  }, `Application ${status}`)
})

/**
 * @desc    Create application (admin - for testing/seeding)
 * @route   POST /api/admin/grants/applications
 * @access  Private (Admin)
 */
const createApplication = asyncHandler(async (req, res, next) => {
  const { roundId, title, description, fundingPurpose, status } = req.body

  if (!roundId || !title || !description || !fundingPurpose) {
    return next(new ApiError('roundId, title, description, and fundingPurpose are required', 400))
  }

  const round = await GrantRound.findById(roundId)
  if (!round) {
    return next(new ApiError('Grant round not found', 404))
  }

  // Find an artist user to attach, or use admin
  let applicantId = req.body.applicantId
  if (!applicantId) {
    // Find existing applicants in this round to avoid duplicates
    const existingApplicantIds = await GrantApplication.find({ round: roundId }).distinct('applicant')

    // Find an artist who hasn't applied yet
    const artist = await User.findOne({
      role: 'artist',
      _id: { $nin: existingApplicantIds },
    })
    if (artist) {
      applicantId = artist._id
    } else {
      // Fallback: find any user who hasn't applied yet
      const anyUser = await User.findOne({
        _id: { $nin: existingApplicantIds },
      })
      if (!anyUser) {
        return next(new ApiError('All users have already applied to this round. Please specify a different applicantId.', 400))
      }
      applicantId = anyUser._id
    }
  } else {
    // Check if this applicant already applied
    const existing = await GrantApplication.findOne({ round: roundId, applicant: applicantId })
    if (existing) {
      return next(new ApiError('This user has already applied to this round', 400))
    }
  }

  const appStatus = status && Object.values(APPLICATION_STATUS).includes(status)
    ? status
    : APPLICATION_STATUS.APPROVED

  const application = await GrantApplication.create({
    round: roundId,
    applicant: applicantId,
    title: title.trim(),
    description: description.trim(),
    fundingPurpose: fundingPurpose.trim(),
    status: appStatus,
    votes: 0,
    voters: [],
    reviewedBy: req.admin.id,
    reviewedAt: new Date(),
  })

  // Increment round total applications
  await GrantRound.findByIdAndUpdate(roundId, { $inc: { totalApplications: 1 } })

  const populated = await GrantApplication.findById(application._id)
    .populate('applicant', 'displayName walletAddress avatar isVerified')
    .populate('round', 'title status')

  return successResponse(res, populated, 'Application created', 201)
})

/**
 * @desc    Close round and pick winner
 * @route   PATCH /api/admin/grants/rounds/:id/close
 * @access  Private (Admin)
 */
const closeRound = asyncHandler(async (req, res, next) => {
  const round = await GrantRound.findById(req.params.id)

  if (!round) {
    return next(new ApiError('Grant round not found', 404))
  }

  // Find top voted application
  const topApplication = await GrantApplication.findOne({
    round: round._id,
    status: APPLICATION_STATUS.APPROVED,
  })
    .sort({ votes: -1 })
    .limit(1)
    .populate('applicant', 'displayName walletAddress avatar')

  round.status = ROUND_STATUS.COMPLETED

  let payoutResult = null

  if (topApplication && topApplication.votes > 0) {
    round.winner = topApplication._id
    topApplication.status = APPLICATION_STATUS.WINNER
    topApplication.fundedAt = new Date()
    topApplication.fundedAmount = round.fundingAmount || 0

    // Automatic SOL transfer to winner's wallet
    const winnerWallet = topApplication.applicant?.walletAddress
    const grantAmountSol = round.fundingAmount || 0

    if (winnerWallet && grantAmountSol > 0) {
      try {
        payoutResult = await sendGrantPayout(
          winnerWallet,
          grantAmountSol,
          round.title || `Round #${round._id}`
        )
      } catch (err) {
        console.error('[GRANT] Payout failed:', err.message)
        payoutResult = { success: false, error: err.message }
      }
    }

    await topApplication.save()
  }

  await round.save()

  // Populate winner details for response
  await round.populate({
    path: 'winner',
    populate: { path: 'applicant', select: 'displayName avatar walletAddress' },
  })

  return successResponse(res, {
    id: round._id,
    status: round.status,
    winner: round.winner,
    topApplication: topApplication
      ? {
          id: topApplication._id,
          title: topApplication.title,
          votes: topApplication.votes,
          fundedAmount: topApplication.fundedAmount,
          walletAddress: topApplication.applicant?.walletAddress,
        }
      : null,
    payout: payoutResult,
  }, payoutResult?.success
    ? `Round closed! ${topApplication.fundedAmount} SOL sent to winner`
    : 'Round closed and winner selected')
})

module.exports = {
  // Rounds
  getAllRounds,
  createRound,
  updateRound,
  deleteRound,
  closeRound,
  // Applications
  getAllApplications,
  getApplicationById,
  updateApplicationStatus,
  createApplication,
}
