const mongoose = require('mongoose')

const BID_STATUS = {
  ACTIVE: 'active',
  OUTBID: 'outbid',
  WON: 'won',
  REFUNDED: 'refunded',
  CANCELLED: 'cancelled',
}

const bidSchema = new mongoose.Schema(
  {
    // Auction reference
    auction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Auction',
      required: [true, 'Auction is required'],
    },

    // NFT reference (for easier queries)
    nft: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NFT',
      required: [true, 'NFT is required'],
    },

    // Bidder
    bidder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Bidder is required'],
    },

    // Bid amount
    amount: {
      type: Number,
      required: [true, 'Bid amount is required'],
      min: [0, 'Bid amount cannot be negative'],
    },

    // Status
    status: {
      type: String,
      enum: Object.values(BID_STATUS),
      default: BID_STATUS.ACTIVE,
    },

    // Is this the current highest bid?
    isHighestBid: {
      type: Boolean,
      default: true,
    },

    // Was auction extended due to this bid?
    causedExtension: {
      type: Boolean,
      default: false,
    },

    // Transaction hash (if applicable for blockchain)
    transactionHash: {
      type: String,
      trim: true,
      default: '',
    },

    // IP address for security/fraud prevention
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

// Indexes for faster queries
bidSchema.index({ auction: 1, createdAt: -1 })
bidSchema.index({ bidder: 1, createdAt: -1 })
bidSchema.index({ nft: 1 })
bidSchema.index({ auction: 1, amount: -1 })
bidSchema.index({ auction: 1, bidder: 1 })

// Static: Get highest bid for auction
bidSchema.statics.getHighestBid = async function (auctionId) {
  return this.findOne({ auction: auctionId })
    .sort({ amount: -1 })
    .populate('bidder', 'displayName walletAddress avatar')
}

// Static: Get bid history for auction
bidSchema.statics.getBidHistory = async function (auctionId, limit = 20) {
  return this.find({ auction: auctionId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('bidder', 'displayName walletAddress avatar')
}

// Static: Get user's bids
bidSchema.statics.getUserBids = async function (userId, status = null) {
  const filter = { bidder: userId }
  if (status) filter.status = status

  return this.find(filter)
    .sort({ createdAt: -1 })
    .populate('auction')
    .populate('nft', 'title image')
}

// Export status constants
module.exports = mongoose.model('Bid', bidSchema)
module.exports.BID_STATUS = BID_STATUS
