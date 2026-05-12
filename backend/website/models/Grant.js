const mongoose = require('mongoose')
const { GRANTS } = require('../../utils/constants')

// ============================
// GRANT ROUND STATUS
// ============================
const ROUND_STATUS = {
  UPCOMING: 'upcoming',
  ACTIVE: 'active',
  VOTING: 'voting',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
}

// ============================
// APPLICATION STATUS
// ============================
const APPLICATION_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  FUNDED: 'funded',
  WINNER: 'winner',
}

// ============================
// GRANT ROUND SCHEMA
// ============================
const grantRoundSchema = new mongoose.Schema(
  {
    // Round number/name
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: 100,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },

    // Funding amount for this round
    fundingAmount: {
      type: Number,
      required: true,
      default: GRANTS.THRESHOLD,
      min: 0,
    },

    // Current fund balance (from platform fees)
    currentBalance: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Timeline
    applicationStartDate: {
      type: Date,
      required: true,
    },

    applicationEndDate: {
      type: Date,
      required: true,
    },

    votingStartDate: {
      type: Date,
      required: true,
    },

    votingEndDate: {
      type: Date,
      required: true,
    },

    // Status
    status: {
      type: String,
      enum: Object.values(ROUND_STATUS),
      default: ROUND_STATUS.UPCOMING,
    },

    // Winner
    winner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GrantApplication',
      default: null,
    },

    // Stats
    totalApplications: {
      type: Number,
      default: 0,
    },

    totalVotes: {
      type: Number,
      default: 0,
    },

    // Created by (admin)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
)

// Virtual: Check if applications are open
grantRoundSchema.virtual('isApplicationOpen').get(function () {
  const now = new Date()
  return (
    this.status === ROUND_STATUS.ACTIVE &&
    now >= this.applicationStartDate &&
    now <= this.applicationEndDate
  )
})

// Virtual: Check if voting is open
grantRoundSchema.virtual('isVotingOpen').get(function () {
  const now = new Date()
  return (
    this.status === ROUND_STATUS.VOTING &&
    now >= this.votingStartDate &&
    now <= this.votingEndDate
  )
})

// Virtual: Check if funding threshold is met
grantRoundSchema.virtual('isThresholdMet').get(function () {
  return this.currentBalance >= this.fundingAmount
})

// Indexes
grantRoundSchema.index({ status: 1 })
grantRoundSchema.index({ votingEndDate: 1 })
grantRoundSchema.index({ createdAt: -1 })

// ============================
// GRANT APPLICATION SCHEMA
// ============================
const grantApplicationSchema = new mongoose.Schema(
  {
    // Round this application belongs to
    round: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GrantRound',
      required: [true, 'Grant round is required'],
    },

    // Applicant (must be an artist)
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Applicant is required'],
    },

    // Application details
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      maxlength: 200,
    },

    description: {
      type: String,
      required: [true, 'Project description is required'],
      trim: true,
      maxlength: 5000,
    },

    // What the grant will be used for
    fundingPurpose: {
      type: String,
      required: [true, 'Funding purpose is required'],
      trim: true,
      maxlength: 2000,
    },

    // Portfolio/previous work links
    portfolioLinks: [{
      type: String,
      trim: true,
    }],

    // Social media links
    socialLinks: {
      twitter: { type: String, trim: true, default: '' },
      instagram: { type: String, trim: true, default: '' },
      website: { type: String, trim: true, default: '' },
    },

    // Status
    status: {
      type: String,
      enum: Object.values(APPLICATION_STATUS),
      default: APPLICATION_STATUS.PENDING,
    },

    // Votes received
    votes: {
      type: Number,
      default: 0,
    },

    // Voters (to prevent double voting - also tracked in User model)
    voters: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    }],

    // Admin review
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    reviewNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },

    // If funded
    fundedAt: {
      type: Date,
      default: null,
    },

    fundedAmount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
)

// Indexes
grantApplicationSchema.index({ round: 1, applicant: 1 }, { unique: true })
grantApplicationSchema.index({ round: 1, status: 1 })
grantApplicationSchema.index({ round: 1, votes: -1 })
grantApplicationSchema.index({ applicant: 1 })

// Static: Get top applications by votes for a round
grantApplicationSchema.statics.getTopApplications = async function (roundId, limit = 10) {
  return this.find({
    round: roundId,
    status: APPLICATION_STATUS.APPROVED,
  })
    .sort({ votes: -1 })
    .limit(limit)
    .populate('applicant', 'displayName walletAddress avatar')
}

const GrantRound = mongoose.model('GrantRound', grantRoundSchema)
const GrantApplication = mongoose.model('GrantApplication', grantApplicationSchema)

module.exports = {
  GrantRound,
  GrantApplication,
  ROUND_STATUS,
  APPLICATION_STATUS,
}
