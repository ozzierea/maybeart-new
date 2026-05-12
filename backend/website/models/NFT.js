const mongoose = require('mongoose')
const { NFT_CATEGORIES, NFT_TYPES, LISTING_TYPES, COPYRIGHT_TRANSFER, ROYALTY_SHARES } = require('../../utils/constants')

const nftSchema = new mongoose.Schema(
  {
    // Basic Info
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },

    slug: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },

    image: {
      type: String,
      required: [true, 'Image is required'],
    },

    // Additional images (up to 10 total, for showing artwork from different angles)
    images: [{
      type: String,
      trim: true,
    }],

    // Music NFT Fields
    isMusic: {
      type: Boolean,
      default: false,
    },

    audioFile: {
      type: String,
      trim: true,
    },

    musicDetails: {
      genre: {
        type: String,
        trim: true,
        maxlength: 50,
      },
      duration: {
        type: Number,  // Duration in seconds
        min: 0,
      },
      bpm: {
        type: Number,
        min: 0,
      },
    },

    // Fractionalized Royalty Shares (for music rights)
    hasRoyaltyShares: {
      type: Boolean,
      default: false,
    },

    royaltyShareConfig: {
      totalShares: {
        type: Number,
        default: ROYALTY_SHARES.TOTAL_SHARES,  // 10 shares = 100%
      },
      shareIncrement: {
        type: Number,
        default: ROYALTY_SHARES.SHARE_INCREMENT,  // Each share = 10%
      },
      pricePerShare: {
        type: Number,
        min: 0,
        default: 0,
      },
      sharesAvailable: {
        type: Number,
        default: ROYALTY_SHARES.TOTAL_SHARES,  // Starts with all shares available
      },
      sharesSold: {
        type: Number,
        default: 0,
      },
    },

    // Category & Type
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: NFT_CATEGORIES,
        message: 'Invalid category',
      },
    },

    type: {
      type: String,
      required: [true, 'Type is required'],
      enum: {
        values: NFT_TYPES,
        message: 'Type must be either digital or physical',
      },
      default: 'digital',
    },

    // Pricing
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },

    // Listing Type
    listingType: {
      type: String,
      enum: {
        values: LISTING_TYPES,
        message: 'Listing type must be either fixed or auction',
      },
      default: 'fixed',
    },

    // Copyright Transfer Type (set by seller)
    copyrightTransfer: {
      type: String,
      enum: {
        values: Object.values(COPYRIGHT_TRANSFER),
        message: 'Copyright transfer must be either license_only or full_copyright',
      },
      default: COPYRIGHT_TRANSFER.LICENSE_ONLY,
    },

    // Whether seller has signed the listing agreement
    sellerAgreementSigned: {
      type: Boolean,
      default: false,
    },

    // Whether buyer has signed the purchase agreement
    buyerAgreementSigned: {
      type: Boolean,
      default: false,
    },

    // Creator & Owner
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Physical Art Specific Fields
    physicalDetails: {
      dimensions: {
        width: {
          type: Number,
          min: 0,
        },
        height: {
          type: Number,
          min: 0,
        },
        depth: {
          type: Number,
          min: 0,
        },
        unit: {
          type: String,
          enum: ['cm', 'inch'],
          default: 'cm',
        },
      },
      weight: {
        value: {
          type: Number,
          min: 0,
        },
        unit: {
          type: String,
          enum: ['kg', 'lb'],
          default: 'kg',
        },
      },
      medium: {
        type: String,
        trim: true,
        maxlength: 100,
      },
      yearCreated: {
        type: Number,
      },
      shipsFrom: {
        type: String,
        trim: true,
        maxlength: 100,
      },
      shippingInfo: {
        type: String,
        trim: true,
        maxlength: 500,
      },
    },

    // Blockchain Data
    mintAddress: {
      type: String,
      trim: true,
      sparse: true,
      index: true,
    },

    mintSignature: {
      type: String,
      trim: true,
    },

    mintedAt: {
      type: Date,
    },

    isMinted: {
      type: Boolean,
      default: false,
    },

    // IPFS Data
    ipfsImageUrl: {
      type: String,
      trim: true,
    },

    ipfsMetadataUrl: {
      type: String,
      trim: true,
    },

    ipfsImageHttpUrl: {
      type: String,
      trim: true,
    },

    ipfsMetadataHttpUrl: {
      type: String,
      trim: true,
    },

    ipfsAudioUrl: {
      type: String,
      trim: true,
    },

    // Status
    isListed: {
      type: Boolean,
      default: true,
    },

    isSold: {
      type: Boolean,
      default: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // Admin moderation
    adminNote: {
      type: String,
      trim: true,
      default: '',
    },

    adminNoteUpdatedAt: {
      type: Date,
    },

    hiddenAt: {
      type: Date,
    },

    // Stats
    stats: {
      views: {
        type: Number,
        default: 0,
      },
      likes: {
        type: Number,
        default: 0,
      },
    },

    // Users who liked this NFT
    likedBy: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    }],

    // Tags for search
    tags: [{
      type: String,
      trim: true,
      lowercase: true,
    }],

    // Royalty percentage for secondary sales
    royaltyPercent: {
      type: Number,
      min: 0,
      max: 15,
      default: 5,
    },

    // Transaction history
    transactionHistory: [{
      from: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      to: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      price: {
        type: Number,
      },
      transactionType: {
        type: String,
        enum: ['mint', 'sale', 'transfer', 'blockchain_mint'],
      },
      txSignature: {
        type: String,
        trim: true,
      },
      transactionDate: {
        type: Date,
        default: Date.now,
      },
    }],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
)

// Virtual for checking if NFT is available for purchase
nftSchema.virtual('isAvailable').get(function () {
  return this.isListed && !this.isSold && this.isActive
})

// Auto-generate slug from title before saving
nftSchema.pre('save', async function () {
  if (this.isModified('title') || !this.slug) {
    let base = this.title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 60)
    // Add short unique suffix from _id
    const suffix = this._id.toString().slice(-6)
    this.slug = `${base}-${suffix}`
  }
})

// Index for faster queries (slug index already created by unique: true on the field)
nftSchema.index({ creator: 1 })
nftSchema.index({ owner: 1 })
nftSchema.index({ category: 1 })
nftSchema.index({ type: 1 })
nftSchema.index({ price: 1 })
nftSchema.index({ isListed: 1, isSold: 1, isActive: 1 })
nftSchema.index({ createdAt: -1 })
nftSchema.index({ title: 'text', description: 'text', tags: 'text' })
nftSchema.index({ isMusic: 1 })
nftSchema.index({ hasRoyaltyShares: 1 })

module.exports = mongoose.model('NFT', nftSchema)
