const mongoose = require('mongoose')
const { AUCTION_STATUS } = require('../../utils/constants')

const auctionSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
    },

    // NFT being auctioned
    nft: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NFT',
      required: [true, 'NFT is required'],
    },

    // Seller (NFT owner)
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller is required'],
    },

    // Pricing
    startingPrice: {
      type: Number,
      required: [true, 'Starting price is required'],
      min: [0, 'Starting price cannot be negative'],
    },

    reservePrice: {
      type: Number,
      min: [0, 'Reserve price cannot be negative'],
      default: 0,
    },

    currentBid: {
      type: Number,
      default: 0,
    },

    // Minimum bid increment
    minBidIncrement: {
      type: Number,
      min: [0, 'Minimum bid increment cannot be negative'],
      default: 1,
    },

    // Timing
    startTime: {
      type: Date,
      required: [true, 'Start time is required'],
    },

    endTime: {
      type: Date,
      required: [true, 'End time is required'],
    },

    // Status
    status: {
      type: String,
      enum: Object.values(AUCTION_STATUS),
      default: AUCTION_STATUS.ACTIVE,
    },

    // Winner
    winner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    winningBid: {
      type: Number,
      default: 0,
    },

    // Bid count
    totalBids: {
      type: Number,
      default: 0,
    },

    // Highest bidder (current leading bidder)
    highestBidder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    // Auto-extend auction if bid placed in last minutes
    autoExtend: {
      type: Boolean,
      default: true,
    },

    autoExtendMinutes: {
      type: Number,
      default: 5,
      min: 1,
      max: 30,
    },

    // Track if auction was extended
    timesExtended: {
      type: Number,
      default: 0,
    },

    // Maximum times auction can be extended (0 = unlimited)
    maxExtensions: {
      type: Number,
      default: 3,
      min: 0,
      max: 50,
    },

    // Cancelled reason (if applicable)
    cancelReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    // Completed transaction reference (will be filled when sale completes)
    completedAt: {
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

// Virtual: Check if auction is currently active
auctionSchema.virtual('isLive').get(function () {
  const now = new Date()
  return (
    this.status === AUCTION_STATUS.ACTIVE &&
    now >= this.startTime &&
    now <= this.endTime
  )
})

// Virtual: Time remaining in milliseconds
auctionSchema.virtual('timeRemaining').get(function () {
  if (this.status !== AUCTION_STATUS.ACTIVE) return 0
  const now = new Date()
  const remaining = this.endTime - now
  return remaining > 0 ? remaining : 0
})

// Virtual: Check if reserve is met
auctionSchema.virtual('reserveMet').get(function () {
  if (this.reservePrice === 0) return true
  return this.currentBid >= this.reservePrice
})

// Method: Get minimum next bid amount
auctionSchema.methods.getMinNextBid = function () {
  if (this.currentBid === 0) {
    return this.startingPrice
  }
  return this.currentBid + this.minBidIncrement
}

// Method: Check if auction should be extended
auctionSchema.methods.shouldExtend = function () {
  if (!this.autoExtend) return false

  // Stop extending if max extensions reached
  if (this.maxExtensions > 0 && this.timesExtended >= this.maxExtensions) return false

  const now = new Date()
  const extendThreshold = this.autoExtendMinutes * 60 * 1000
  const timeToEnd = this.endTime - now

  return timeToEnd > 0 && timeToEnd <= extendThreshold
}

// Method: Extend auction
auctionSchema.methods.extend = function () {
  const extensionMs = this.autoExtendMinutes * 60 * 1000
  this.endTime = new Date(this.endTime.getTime() + extensionMs)
  this.timesExtended += 1
}

// Indexes
// Auto-generate slug before saving (uses NFT title for SEO-friendly URLs)
auctionSchema.pre('save', async function () {
  if (!this.slug) {
    const suffix = this._id.toString().slice(-6)
    try {
      const NFT = mongoose.model('NFT')
      const nft = await NFT.findById(this.nft).select('title')
      if (nft && nft.title) {
        const base = nft.title
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '')
          .substring(0, 50)
        this.slug = `auction-${base}-${suffix}`
      } else {
        this.slug = `auction-${suffix}`
      }
    } catch {
      this.slug = `auction-${suffix}`
    }
  }
})

// slug index already created by unique: true on the field
auctionSchema.index({ nft: 1 })
auctionSchema.index({ seller: 1 })
auctionSchema.index({ status: 1 })
auctionSchema.index({ endTime: 1 })
auctionSchema.index({ startTime: 1, endTime: 1, status: 1 })

module.exports = mongoose.model('Auction', auctionSchema)
