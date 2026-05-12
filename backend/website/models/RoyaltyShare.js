const mongoose = require('mongoose')
const { ROYALTY_SHARES } = require('../../utils/constants')

const royaltyShareSchema = new mongoose.Schema(
  {
    // The Music NFT this share belongs to
    nft: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NFT',
      required: [true, 'NFT is required'],
    },

    // Who owns this share
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
    },

    // Who sold this share (the original artist/seller)
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller is required'],
    },

    // Number of shares (each share = 10% = 1 unit)
    shares: {
      type: Number,
      required: [true, 'Number of shares is required'],
      min: [1, 'Must buy at least 1 share'],
      max: [ROYALTY_SHARES.TOTAL_SHARES, `Cannot exceed ${ROYALTY_SHARES.TOTAL_SHARES} shares`],
    },

    // Percentage of royalty rights (shares * 10%)
    percentOwned: {
      type: Number,
      required: true,
      min: [ROYALTY_SHARES.SHARE_INCREMENT, `Minimum ${ROYALTY_SHARES.SHARE_INCREMENT}%`],
      max: [100, 'Cannot exceed 100%'],
    },

    // Price paid per share in SOL
    pricePerShare: {
      type: Number,
      required: true,
      min: 0,
    },

    // Total price paid in SOL
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    // Transaction signature on Solana
    txSignature: {
      type: String,
      trim: true,
    },

    // Earnings tracking
    totalEarnings: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Earnings history from NFT sales
    earningsHistory: [
      {
        amount: { type: Number, required: true },
        salePrice: { type: Number, required: true },
        royaltyPercent: { type: Number, required: true },
        fromSale: { type: String, trim: true }, // tx signature of the sale
        distributedAt: { type: Date, default: Date.now },
      },
    ],

    // Status
    status: {
      type: String,
      enum: ['active', 'transferred', 'cancelled'],
      default: 'active',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
)

// Indexes
royaltyShareSchema.index({ nft: 1 })
royaltyShareSchema.index({ owner: 1 })
royaltyShareSchema.index({ seller: 1 })
royaltyShareSchema.index({ nft: 1, owner: 1 })

module.exports = mongoose.model('RoyaltyShare', royaltyShareSchema)
