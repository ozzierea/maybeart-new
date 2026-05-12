const mongoose = require('mongoose')
const { ORDER_STATUS, DISPUTE_STATUS, FEE_DISTRIBUTION } = require('../../utils/constants')

// ============================
// ORDER SCHEMA
// ============================
const orderSchema = new mongoose.Schema(
  {
    // Order number (human readable, auto-generated)
    orderNumber: {
      type: String,
      unique: true,
      default: function () {
        const date = new Date()
        const year = date.getFullYear().toString().slice(-2)
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        const random = Math.floor(Math.random() * 100000).toString().padStart(5, '0')
        return `MA${year}${month}${day}${random}`
      },
    },

    // NFT being purchased (must be physical type)
    nft: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NFT',
      required: [true, 'NFT is required'],
    },

    // Buyer
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Buyer is required'],
    },

    // Seller
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller is required'],
    },

    // Pricing
    price: {
      type: Number,
      required: true,
      min: 0,
    },

    // Platform fee breakdown
    fees: {
      platformFee: {
        type: Number,
        default: 0,
      },
      sellerAmount: {
        type: Number,
        default: 0,
      },
      grantsAmount: {
        type: Number,
        default: 0,
      },
      operationsAmount: {
        type: Number,
        default: 0,
      },
      treasuryAmount: {
        type: Number,
        default: 0,
      },
    },

    // Shipping address
    shippingAddress: {
      fullName: {
        type: String,
        required: true,
        trim: true,
      },
      addressLine1: {
        type: String,
        required: true,
        trim: true,
      },
      addressLine2: {
        type: String,
        trim: true,
        default: '',
      },
      city: {
        type: String,
        required: true,
        trim: true,
      },
      state: {
        type: String,
        trim: true,
        default: '',
      },
      postalCode: {
        type: String,
        required: true,
        trim: true,
      },
      country: {
        type: String,
        required: true,
        trim: true,
      },
      phone: {
        type: String,
        trim: true,
        default: '',
      },
    },

    // Order status
    status: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      default: ORDER_STATUS.PROCESSING,
    },

    // Shipping tracking
    tracking: {
      carrier: {
        type: String,
        trim: true,
        default: '',
      },
      trackingNumber: {
        type: String,
        trim: true,
        default: '',
      },
      trackingUrl: {
        type: String,
        trim: true,
        default: '',
      },
      shippedAt: {
        type: Date,
        default: null,
      },
      estimatedDelivery: {
        type: Date,
        default: null,
      },
    },

    // Delivery confirmation
    deliveredAt: {
      type: Date,
      default: null,
    },

    deliveryConfirmedBy: {
      type: String,
      enum: ['buyer', 'system', 'admin'],
      default: null,
    },

    // Payment info
    paymentMethod: {
      type: String,
      enum: ['crypto', 'card'],
      default: 'crypto',
    },

    paymentTransactionHash: {
      type: String,
      trim: true,
      default: '',
    },

    paidAt: {
      type: Date,
      default: null,
    },

    // Cancellation
    cancelledAt: {
      type: Date,
      default: null,
    },

    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    cancelReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },

    // Escrow tracking
    escrow: {
      status: {
        type: String,
        enum: ['held', 'released', 'refunded', 'none'],
        default: 'held',
      },
      amount: {
        type: Number,
        default: 0,
      },
      heldAt: {
        type: Date,
        default: null,
      },
      releasedAt: {
        type: Date,
        default: null,
      },
      releaseTransactionHash: {
        type: String,
        trim: true,
        default: '',
      },
    },

    // NFT Claim tracking (physical art: minting happens after delivery confirmation)
    nftClaimed: {
      type: Boolean,
      default: false,
    },
    nftClaimedAt: {
      type: Date,
      default: null,
    },
    nftMintAddress: {
      type: String,
      trim: true,
      default: '',
    },
    nftMintSignature: {
      type: String,
      trim: true,
      default: '',
    },

    // Dispute reference
    dispute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dispute',
      default: null,
    },

    // Notes
    buyerNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },

    sellerNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
  },
  {
    timestamps: true,
  }
)

// Calculate fees and escrow before save
orderSchema.pre('save', function () {
  if (this.isModified('price') || this.isNew) {
    const price = this.price
    this.fees.sellerAmount = parseFloat((price * FEE_DISTRIBUTION.SELLER).toFixed(2))
    this.fees.grantsAmount = parseFloat((price * FEE_DISTRIBUTION.GRANTS).toFixed(2))
    this.fees.operationsAmount = parseFloat((price * FEE_DISTRIBUTION.OPERATIONS).toFixed(2))
    this.fees.treasuryAmount = parseFloat((price * FEE_DISTRIBUTION.TREASURY).toFixed(2))
    this.fees.platformFee = parseFloat(
      (this.fees.grantsAmount + this.fees.operationsAmount + this.fees.treasuryAmount).toFixed(2)
    )

    // Set escrow amount (seller's portion held until delivery)
    if (this.isNew && this.escrow.status === 'held') {
      this.escrow.amount = this.fees.sellerAmount
      this.escrow.heldAt = new Date()
    }
  }
})

// Indexes (orderNumber index already created by unique: true on the field)
orderSchema.index({ buyer: 1, createdAt: -1 })
orderSchema.index({ seller: 1, createdAt: -1 })
orderSchema.index({ status: 1 })
orderSchema.index({ nft: 1 })
orderSchema.index({ createdAt: -1 })

// ============================
// DISPUTE SCHEMA
// ============================
const disputeSchema = new mongoose.Schema(
  {
    // Order being disputed
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: [true, 'Order is required'],
    },

    // Who opened the dispute
    openedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Reason for dispute
    reason: {
      type: String,
      required: [true, 'Reason is required'],
      trim: true,
      maxlength: 2000,
    },

    // Status
    status: {
      type: String,
      enum: Object.values(DISPUTE_STATUS),
      default: DISPUTE_STATUS.OPEN,
    },

    // Evidence/attachments
    evidence: [{
      description: {
        type: String,
        trim: true,
      },
      fileUrl: {
        type: String,
        trim: true,
      },
      uploadedAt: {
        type: Date,
        default: Date.now,
      },
      uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    }],

    // Resolution
    resolution: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },

    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    resolvedAt: {
      type: Date,
      default: null,
    },

    // Refund issued?
    refundIssued: {
      type: Boolean,
      default: false,
    },

    refundAmount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
)

// Indexes
disputeSchema.index({ order: 1 })
disputeSchema.index({ openedBy: 1 })
disputeSchema.index({ status: 1 })
disputeSchema.index({ createdAt: -1 })

const Order = mongoose.model('Order', orderSchema)
const Dispute = mongoose.model('Dispute', disputeSchema)

module.exports = {
  Order,
  Dispute,
  ORDER_STATUS,
  DISPUTE_STATUS,
}
