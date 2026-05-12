const mongoose = require('mongoose')

// ============================
// AGREEMENT TYPES
// ============================
const AGREEMENT_TYPE = {
  SELLER_LISTING: 'seller_listing',   // Seller signs when listing an NFT
  BUYER_PURCHASE: 'buyer_purchase',   // Buyer signs when purchasing an NFT
  BIDDER_AUCTION: 'bidder_auction',   // Bidder signs when placing auction bid
  TOKEN_PURCHASE: 'token_purchase',   // User signs when purchasing $MAYBEART tokens
}

// ============================
// COPYRIGHT TRANSFER OPTIONS
// ============================
const COPYRIGHT_TRANSFER = {
  LICENSE_ONLY: 'license_only',       // Buyer gets license, artist retains copyright
  FULL_COPYRIGHT: 'full_copyright',   // Full copyright ownership transfers to buyer
}

// ============================
// AGREEMENT SCHEMA
// ============================
const agreementSchema = new mongoose.Schema(
  {
    // The NFT this agreement is for (null for token purchases)
    nft: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NFT',
      default: null,
    },

    // Who signed this agreement
    signer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Signer is required'],
    },

    // Type of agreement
    agreementType: {
      type: String,
      enum: Object.values(AGREEMENT_TYPE),
      required: [true, 'Agreement type is required'],
    },

    // Copyright transfer type selected by the seller (not applicable for token purchases)
    copyrightTransfer: {
      type: String,
      enum: [...Object.values(COPYRIGHT_TRANSFER), 'not_applicable'],
      default: 'not_applicable',
    },

    // Digital signature (wallet address used to sign)
    signatureWallet: {
      type: String,
      required: [true, 'Signature wallet is required'],
      trim: true,
    },

    // Signer's name (typed name as signature)
    signerName: {
      type: String,
      required: [true, 'Signer name is required'],
      trim: true,
      maxlength: 100,
    },

    // The full agreement text at time of signing (for legal record)
    agreementText: {
      type: String,
      required: true,
    },

    // Agreement version (for tracking changes to terms)
    version: {
      type: String,
      default: '1.0',
    },

    // IP address at time of signing (for legal record)
    ipAddress: {
      type: String,
      trim: true,
      default: '',
    },

    // Timestamp of signing
    signedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
)

// Indexes
agreementSchema.index({ nft: 1, agreementType: 1 })
agreementSchema.index({ signer: 1, createdAt: -1 })
agreementSchema.index({ nft: 1, signer: 1 })

module.exports = mongoose.model('Agreement', agreementSchema)
module.exports.AGREEMENT_TYPE = AGREEMENT_TYPE
module.exports.COPYRIGHT_TRANSFER = COPYRIGHT_TRANSFER
