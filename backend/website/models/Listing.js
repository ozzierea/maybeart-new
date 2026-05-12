const mongoose = require('mongoose')

const LISTING_STATUS = {
  ACTIVE: 'active',
  SOLD: 'sold',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',
}

const listingSchema = new mongoose.Schema(
  {
    // NFT being listed
    nft: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NFT',
      required: [true, 'NFT is required'],
    },

    // Seller
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller is required'],
    },

    // Fixed price
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },

    // Status
    status: {
      type: String,
      enum: Object.values(LISTING_STATUS),
      default: LISTING_STATUS.ACTIVE,
    },

    // Optional expiry date
    expiresAt: {
      type: Date,
      default: null,
    },

    // Buyer (filled when sold)
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    soldAt: {
      type: Date,
      default: null,
    },

    // Transaction hash
    transactionHash: {
      type: String,
      trim: true,
      default: '',
    },

    // Cancellation
    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
)

// Virtual: Check if listing is active and not expired
listingSchema.virtual('isAvailable').get(function () {
  if (this.status !== LISTING_STATUS.ACTIVE) return false
  if (this.expiresAt && new Date() > this.expiresAt) return false
  return true
})

// Indexes
listingSchema.index({ nft: 1 })
listingSchema.index({ seller: 1, status: 1 })
listingSchema.index({ status: 1, createdAt: -1 })
listingSchema.index({ price: 1 })
listingSchema.index({ expiresAt: 1 })

module.exports = mongoose.model('Listing', listingSchema)
module.exports.LISTING_STATUS = LISTING_STATUS
