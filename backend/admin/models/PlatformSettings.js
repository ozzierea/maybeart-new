const mongoose = require('mongoose')

const platformSettingsSchema = new mongoose.Schema(
  {
    // There should only be one settings document
    _id: {
      type: String,
      default: 'platform_settings',
    },

    // ============================
    // FEE SETTINGS
    // ============================
    fees: {
      sellerPercent: {
        type: Number,
        default: 75,
        min: 0,
        max: 100,
      },
      grantsPercent: {
        type: Number,
        default: 10,
        min: 0,
        max: 100,
      },
      operationsPercent: {
        type: Number,
        default: 10,
        min: 0,
        max: 100,
      },
      treasuryPercent: {
        type: Number,
        default: 5,
        min: 0,
        max: 100,
      },
    },

    // ============================
    // TOKEN SETTINGS
    // ============================
    token: {
      pricePerToken: {
        type: Number,
        default: 0.05,
      },
      minPurchase: {
        type: Number,
        default: 10,
      },
      maxPurchase: {
        type: Number,
        default: 100000,
      },
    },

    // ============================
    // STAKING SETTINGS
    // ============================
    staking: {
      minStake: {
        type: Number,
        default: 10,
      },
      votesThreshold: {
        type: Number,
        default: 100,
      },
    },

    // ============================
    // PLATFORM INFO
    // ============================
    platform: {
      name: {
        type: String,
        default: 'MaybeArt',
      },
      description: {
        type: String,
        default: 'Where Art Meets Blockchain',
      },
      maintenanceMode: {
        type: Boolean,
        default: false,
      },
      maintenanceMessage: {
        type: String,
        default: 'Platform is under maintenance. Please check back later.',
      },
    },

    // ============================
    // ANNOUNCEMENTS
    // ============================
    announcements: [
      {
        title: {
          type: String,
          required: true,
        },
        message: {
          type: String,
          required: true,
        },
        type: {
          type: String,
          enum: ['info', 'warning', 'success', 'error'],
          default: 'info',
        },
        isActive: {
          type: Boolean,
          default: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
        expiresAt: {
          type: Date,
          default: null,
        },
      },
    ],

    // ============================
    // WALLETS
    // ============================
    wallets: {
      grants: { type: String, default: process.env.GRANTS_WALLET || '' },
      operations: { type: String, default: process.env.OPERATIONS_WALLET || '' },
      treasury: { type: String, default: process.env.TREASURY_WALLET || '' },
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
    },
  },
  {
    timestamps: true,
  }
)

/**
 * Get or create settings (singleton pattern)
 */
platformSettingsSchema.statics.getSettings = async function () {
  let settings = await this.findById('platform_settings')

  if (!settings) {
    settings = await this.create({ _id: 'platform_settings' })
  }

  // Populate empty wallets from env vars
  let needsSave = false
  if (!settings.wallets.grants && process.env.GRANTS_WALLET) {
    settings.wallets.grants = process.env.GRANTS_WALLET
    needsSave = true
  }
  if (!settings.wallets.operations && process.env.OPERATIONS_WALLET) {
    settings.wallets.operations = process.env.OPERATIONS_WALLET
    needsSave = true
  }
  if (!settings.wallets.treasury && process.env.TREASURY_WALLET) {
    settings.wallets.treasury = process.env.TREASURY_WALLET
    needsSave = true
  }
  if (needsSave) {
    await settings.save()
  }

  return settings
}

const PlatformSettings = mongoose.model('PlatformSettings', platformSettingsSchema)

module.exports = PlatformSettings
