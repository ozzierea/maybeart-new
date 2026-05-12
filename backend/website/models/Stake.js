const mongoose = require('mongoose')

const STAKE_STATUS = {
  ACTIVE: 'active',
  UNSTAKED: 'unstaked',
}

const STAKE_ACTION = {
  STAKE: 'stake',
  UNSTAKE: 'unstake',
}

const stakeSchema = new mongoose.Schema(
  {
    // User who staked
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
    },

    // Amount staked
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [1, 'Amount must be at least 1'],
    },

    // Status
    status: {
      type: String,
      enum: Object.values(STAKE_STATUS),
      default: STAKE_STATUS.ACTIVE,
    },

    // Timestamps
    stakedAt: {
      type: Date,
      default: Date.now,
    },

    unstakedAt: {
      type: Date,
      default: null,
    },

    // Transaction hash (if applicable for blockchain)
    transactionHash: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
)

// Indexes
stakeSchema.index({ user: 1, status: 1 })
stakeSchema.index({ user: 1, createdAt: -1 })
stakeSchema.index({ status: 1 })

// Static: Get user's total staked amount
stakeSchema.statics.getUserTotalStaked = async function (userId) {
  const result = await this.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(userId), status: STAKE_STATUS.ACTIVE } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ])
  return result.length > 0 ? result[0].total : 0
}

// Static: Get user's active stakes
stakeSchema.statics.getUserActiveStakes = async function (userId) {
  return this.find({ user: userId, status: STAKE_STATUS.ACTIVE })
    .sort({ createdAt: -1 })
}

// Staking history model for tracking all stake/unstake actions
const stakeHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    action: {
      type: String,
      enum: Object.values(STAKE_ACTION),
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
    },

    // Balance after action
    balanceAfter: {
      available: {
        type: Number,
        default: 0,
      },
      staked: {
        type: Number,
        default: 0,
      },
    },

    // Voting power after action
    votingPowerAfter: {
      type: Number,
      default: 0,
    },

    transactionHash: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
)

stakeHistorySchema.index({ user: 1, createdAt: -1 })
stakeHistorySchema.index({ action: 1 })

const Stake = mongoose.model('Stake', stakeSchema)
const StakeHistory = mongoose.model('StakeHistory', stakeHistorySchema)

module.exports = {
  Stake,
  StakeHistory,
  STAKE_STATUS,
  STAKE_ACTION,
}
