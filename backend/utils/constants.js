// ============================
// PLATFORM FEE DISTRIBUTION
// ============================
const FEE_DISTRIBUTION = {
  SELLER: 0.75,       // 75% to seller
  GRANTS: 0.10,       // 10% to grant fund
  OPERATIONS: 0.10,   // 10% to operations
  TREASURY: 0.05,     // 5% to treasury
}

// ============================
// NFT
// ============================
const NFT_CATEGORIES = [
  'Digital Art',
  'Painting',
  'Photography',
  'Illustration',
  'Abstract',
  'Generative',
  'Pixel Art',
  '3D Art',
  'Mixed Media',
  'Music',
  'Video',
  'Animation',
]

const NFT_TYPES = ['digital', 'physical']

const LISTING_TYPES = ['fixed', 'auction']

// ============================
// STAKING & VOTING
// ============================
const STAKING = {
  MIN_STAKE: 10,
  VOTES_THRESHOLD: 100,   // 100 tokens = 1 vote
  MAX_VOTES_PER_WALLET: 1,
}

// ============================
// GRANTS
// ============================
const GRANTS = {
  THRESHOLD: 5000,  // $5,000 per round
}

// ============================
// FILE UPLOAD
// ============================
const UPLOAD = {
  MAX_SIZE: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024,  // 10MB
  MAX_AUDIO_SIZE: parseInt(process.env.MAX_AUDIO_SIZE) || 50 * 1024 * 1024,  // 50MB for audio
  ALLOWED_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
  ALLOWED_AUDIO_TYPES: ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/flac', 'audio/aac', 'audio/ogg', 'audio/webm'],
  FOLDERS: {
    NFTS: 'nfts',
    AVATARS: 'avatars',
    DISPUTES: 'disputes',
    MUSIC: 'music',
  },
}

// ============================
// ORDER STATUS
// ============================
const ORDER_STATUS = {
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  DISPUTED: 'disputed',
}

// ============================
// DISPUTE STATUS
// ============================
const DISPUTE_STATUS = {
  OPEN: 'open',
  INVESTIGATING: 'investigating',
  RESOLVED: 'resolved',
}

// ============================
// AUCTION STATUS
// ============================
const AUCTION_STATUS = {
  ACTIVE: 'active',
  ENDED: 'ended',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
}

// ============================
// USER ROLES
// ============================
const USER_ROLES = {
  USER: 'user',
  ARTIST: 'artist',
  ADMIN: 'admin',
}

// ============================
// TOKEN
// ============================
const TOKEN = {
  PRICE_SOL: 0.002,         // Price per token in SOL
  CARD_FEE_PERCENT: 0.03,   // 3%
  MIN_PURCHASE: 100,
}

// ============================
// COPYRIGHT TRANSFER
// ============================
const COPYRIGHT_TRANSFER = {
  LICENSE_ONLY: 'license_only',       // Buyer gets license, artist retains copyright
  FULL_COPYRIGHT: 'full_copyright',   // Full copyright ownership transfers to buyer
}

// ============================
// TOKEN REWARDS (sent after NFT purchase)
// ============================
const TOKEN_REWARDS = {
  BUYER_GIFT_AMOUNT: 50,        // 50 $MAYBEART tokens gifted to every buyer
  ARTIST_REWARD_PERCENT: 5,     // 5% of sale value converted to tokens
  TOKEN_PRICE_SOL: 0.002,       // 1 $MAYBEART = 0.002 SOL (for conversion)
  DECIMALS: 9,                  // Token decimals (same as SOL)
}

// ============================
// ROYALTY SHARES (fractionalized music rights)
// ============================
const ROYALTY_SHARES = {
  SHARE_INCREMENT: 10,        // Each share = 10% of royalty rights
  TOTAL_SHARES: 10,           // 10 shares = 100%
  MIN_SHARE_PRICE: 0.01,      // Minimum price per share in SOL
}

module.exports = {
  FEE_DISTRIBUTION,
  NFT_CATEGORIES,
  NFT_TYPES,
  LISTING_TYPES,
  STAKING,
  GRANTS,
  UPLOAD,
  ORDER_STATUS,
  DISPUTE_STATUS,
  AUCTION_STATUS,
  USER_ROLES,
  TOKEN,
  TOKEN_REWARDS,
  COPYRIGHT_TRANSFER,
  ROYALTY_SHARES,
}
