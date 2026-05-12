const mongoose = require('mongoose')

const PURCHASE_STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REFUNDED: 'refunded',
}

const PAYMENT_METHOD = {
  CARD: 'card',
  CRYPTO: 'crypto',
}

const tokenPurchaseSchema = new mongoose.Schema(
  {
    // User who purchased
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
    },

    // Token amount purchased
    tokenAmount: {
      type: Number,
      required: [true, 'Token amount is required'],
      min: [1, 'Token amount must be at least 1'],
    },

    // Price per token at time of purchase
    pricePerToken: {
      type: Number,
      required: true,
      min: 0,
    },

    // Subtotal (tokens * price)
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    // Fee (card processing fee)
    fee: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Fee percentage applied
    feePercent: {
      type: Number,
      default: 0,
    },

    // Total amount charged
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    // Currency
    currency: {
      type: String,
      default: 'USD',
      uppercase: true,
    },

    // Payment method
    paymentMethod: {
      type: String,
      enum: Object.values(PAYMENT_METHOD),
      required: true,
    },

    // Status
    status: {
      type: String,
      enum: Object.values(PURCHASE_STATUS),
      default: PURCHASE_STATUS.PENDING,
    },

    // Payment provider reference (Stripe, etc.)
    paymentIntentId: {
      type: String,
      trim: true,
      default: '',
    },

    // Transaction hash (for crypto payments)
    transactionHash: {
      type: String,
      trim: true,
      default: '',
    },

    // Wallet address (for crypto payments)
    walletAddress: {
      type: String,
      trim: true,
      default: '',
    },

    // Completed timestamp
    completedAt: {
      type: Date,
      default: null,
    },

    // Refund details
    refundedAt: {
      type: Date,
      default: null,
    },

    refundReason: {
      type: String,
      trim: true,
      default: '',
    },

    // Error message if failed
    errorMessage: {
      type: String,
      trim: true,
      default: '',
    },

    // IP address for fraud prevention
    ipAddress: {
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
tokenPurchaseSchema.index({ user: 1, createdAt: -1 })
tokenPurchaseSchema.index({ status: 1 })
tokenPurchaseSchema.index({ paymentIntentId: 1 })
tokenPurchaseSchema.index({ createdAt: -1 })

// Static: Get user's total purchased tokens
tokenPurchaseSchema.statics.getUserTotalPurchased = async function (userId) {
  const result = await this.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
        status: PURCHASE_STATUS.COMPLETED,
      },
    },
    { $group: { _id: null, total: { $sum: '$tokenAmount' } } },
  ])
  return result.length > 0 ? result[0].total : 0
}

// Static: Get platform total token sales
tokenPurchaseSchema.statics.getTotalSales = async function () {
  const result = await this.aggregate([
    { $match: { status: PURCHASE_STATUS.COMPLETED } },
    {
      $group: {
        _id: null,
        totalTokens: { $sum: '$tokenAmount' },
        totalRevenue: { $sum: '$totalAmount' },
        totalTransactions: { $sum: 1 },
      },
    },
  ])
  return result.length > 0
    ? result[0]
    : { totalTokens: 0, totalRevenue: 0, totalTransactions: 0 }
}

module.exports = mongoose.model('TokenPurchase', tokenPurchaseSchema)
module.exports.PURCHASE_STATUS = PURCHASE_STATUS
module.exports.PAYMENT_METHOD = PAYMENT_METHOD
