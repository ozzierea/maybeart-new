const mongoose = require('mongoose')
const { USER_ROLES, STAKING } = require('../../utils/constants')

const userSchema = new mongoose.Schema(
  {
    // Wallet address is the primary identifier (Solana)
    walletAddress: {
      type: String,
      required: [true, 'Wallet address is required'],
      unique: true,
      trim: true,
      // NOTE: Do NOT use lowercase:true - Solana addresses are case-sensitive base58
    },

    // Profile Information
    displayName: {
      type: String,
      trim: true,
      maxlength: [50, 'Display name cannot exceed 50 characters'],
      default: '',
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
      default: '',
    },

    bio: {
      type: String,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
      default: '',
    },

    avatar: {
      type: String,
      default: '',
    },

    // Social Links
    socialLinks: {
      twitter: {
        type: String,
        trim: true,
        default: '',
      },
      instagram: {
        type: String,
        trim: true,
        default: '',
      },
      discord: {
        type: String,
        trim: true,
        default: '',
      },
    },

    // User Role
    role: {
      type: String,
      enum: Object.values(USER_ROLES),
      default: USER_ROLES.USER,
    },

    // Token & Staking
    availableTokens: {
      type: Number,
      default: 0,
      min: 0,
    },

    stakedTokens: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Voting Power: 1 vote if stakedTokens >= 100, max 1 per wallet
    votingPower: {
      type: Number,
      default: 0,
      max: STAKING.MAX_VOTES_PER_WALLET,
    },

    // Grant Voting - Track which grant round user has voted in
    votedInRounds: [
      {
        roundId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'GrantRound',
        },
        applicantId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'GrantApplication',
        },
        votedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // Account Status
    isVerified: {
      type: Boolean,
      default: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    isBanned: {
      type: Boolean,
      default: false,
    },

    banReason: {
      type: String,
      trim: true,
      default: '',
    },

    // Stats (will be updated by other operations)
    stats: {
      nftsCreated: {
        type: Number,
        default: 0,
      },
      nftsSold: {
        type: Number,
        default: 0,
      },
      totalEarnings: {
        type: Number,
        default: 0,
      },
      totalSpent: {
        type: Number,
        default: 0,
      },
    },

    // Last login tracking
    lastLoginAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
)

// Virtual for total tokens
userSchema.virtual('totalTokens').get(function () {
  return this.availableTokens + this.stakedTokens
})

// Calculate voting power based on staked tokens
userSchema.methods.calculateVotingPower = function () {
  if (this.stakedTokens >= STAKING.VOTES_THRESHOLD) {
    this.votingPower = STAKING.MAX_VOTES_PER_WALLET
  } else {
    this.votingPower = 0
  }
  return this.votingPower
}

// Check if user has voted in a specific round
userSchema.methods.hasVotedInRound = function (roundId) {
  return this.votedInRounds.some(
    (vote) => vote.roundId.toString() === roundId.toString()
  )
}

// Index for faster queries
// NOTE: walletAddress already has unique:true which creates an index automatically
userSchema.index({ role: 1 })
userSchema.index({ createdAt: -1 })

module.exports = mongoose.model('User', userSchema)
