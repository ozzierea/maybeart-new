/**
 * MaybeArt Platform Constants
 * Shared between Main Site and Admin Panel
 */

// ============================================
// PLATFORM WALLETS
// ============================================
export const PLATFORM_WALLETS = {
  SELLER: '3xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRu1234567',
  GRANTS: '8F3xGkCVZ6gLNbvbYVfrjcqEE9dL9nJnS8VGw1234567',
  TREASURY: '5pBqRVEDjKwYZe2c8B9Qy4NMZW7vKXtmJSDp8765432',
  OPERATIONS: '1aE8niGkCVZ6gLNbvbYVfrjcqEE9dL9nJnS8V9876543',
} as const

// ============================================
// FUND DISTRIBUTION (Per Sale)
// ============================================
export const FUND_DISTRIBUTION = {
  SELLER: 75,      // 75% to seller
  GRANTS: 10,      // 10% to grant fund
  OPERATIONS: 10,  // 10% to operations
  TREASURY: 5,     // 5% to treasury
} as const

// ============================================
// TOKEN CONFIGURATION
// ============================================
export const TOKEN_CONFIG = {
  NAME: 'MAYBEART',
  SYMBOL: '$MAYBEART',
  DECIMALS: 9,
  TOTAL_SUPPLY: 100_000_000,
  CIRCULATING_SUPPLY: 25_000_000,
  PRICE_USD: 0.20,
} as const

// ============================================
// GRANT CONFIGURATION
// ============================================
export const GRANT_CONFIG = {
  TARGET_AMOUNT: 5000,        // $5,000 triggers voting
  MIN_STAKE_FOR_VOTE: 100,    // 100 tokens = 1 vote
  VOTES_PER_WALLET: 1,        // Max 1 vote per wallet
  MAX_GRANT_AMOUNT: 5000,     // Max grant payout
} as const

// ============================================
// STAKING CONFIGURATION
// ============================================
export const STAKING_CONFIG = {
  MIN_STAKE_AMOUNT: 1,
  UNSTAKE_COOLDOWN_DAYS: 0,   // Instant unstaking
  VOTING_POWER_RATIO: 100,    // 100 tokens = 1 vote
} as const

// ============================================
// PLATFORM FEES
// ============================================
export const PLATFORM_FEES = {
  PRIMARY_SALE: 2.5,          // 2.5% on first sale
  SECONDARY_SALE: 5.0,        // 5% on resales
  PHYSICAL_ITEM: 3.0,         // 3% additional for physical
  MINTING: 0,                 // Free minting (platform pays)
  LISTING: 0,                 // Free listing
  WITHDRAWAL: 0.5,            // 0.5% withdrawal fee
  MAX_ROYALTY: 15,            // Max 15% creator royalty
} as const

// ============================================
// NFT CATEGORIES
// ============================================
export const NFT_CATEGORIES = [
  'All',
  'Digital Art',
  'Painting',
  'Photography',
  'Illustration',
  'Abstract',
  '3D Art',
  'Music',
] as const

export type NFTCategory = typeof NFT_CATEGORIES[number]

// ============================================
// NFT TYPES
// ============================================
export const NFT_TYPES = ['digital', 'physical'] as const
export type NFTType = typeof NFT_TYPES[number]

// ============================================
// ORDER STATUS
// ============================================
export const ORDER_STATUS = [
  'pending',
  'processing',
  'shipped',
  'delivered',
  'completed',
  'disputed',
  'cancelled',
  'refunded',
] as const

export type OrderStatus = typeof ORDER_STATUS[number]

// ============================================
// AUCTION STATUS
// ============================================
export const AUCTION_STATUS = [
  'upcoming',
  'live',
  'ended',
  'cancelled',
  'sold',
] as const

export type AuctionStatus = typeof AUCTION_STATUS[number]

// ============================================
// DISPUTE CATEGORIES
// ============================================
export const DISPUTE_CATEGORIES = [
  'item_not_as_described',
  'damaged_item',
  'item_not_received',
  'buyer_remorse',
  'copyright',
  'fraud',
] as const

export type DisputeCategory = typeof DISPUTE_CATEGORIES[number]

export const DISPUTE_CATEGORY_LABELS: Record<DisputeCategory, string> = {
  item_not_as_described: 'Item Not As Described',
  damaged_item: 'Damaged Item',
  item_not_received: 'Item Not Received',
  buyer_remorse: 'Buyer Remorse',
  copyright: 'Copyright Issue',
  fraud: 'Fraud',
}

// ============================================
// DISPUTE STATUS
// ============================================
export const DISPUTE_STATUS = ['open', 'investigating', 'resolved'] as const
export type DisputeStatus = typeof DISPUTE_STATUS[number]

// ============================================
// DISPUTE RESOLUTIONS
// ============================================
export const DISPUTE_RESOLUTIONS = [
  'favor_buyer',
  'favor_seller',
  'partial_refund',
  'mutual_agreement',
  'dismiss',
] as const

export type DisputeResolution = typeof DISPUTE_RESOLUTIONS[number]

// ============================================
// USER ROLES
// ============================================
export const USER_ROLES = ['artist', 'collector', 'admin'] as const
export type UserRole = typeof USER_ROLES[number]

// ============================================
// KYC STATUS
// ============================================
export const KYC_STATUS = ['pending', 'approved', 'rejected', 'not_submitted'] as const
export type KYCStatus = typeof KYC_STATUS[number]

// ============================================
// SHIPPING CONFIGURATION
// ============================================
export const SHIPPING_CONFIG = {
  DAYS_TO_SHIP: 7,            // Seller has 7 days to ship
  ESCROW_HOLD_DAYS: 14,       // Hold payment for 14 days
  TRACKING_REQUIRED: true,    // Tracking number required
} as const

// ============================================
// FILE UPLOAD LIMITS
// ============================================
export const UPLOAD_CONFIG = {
  MAX_FILE_SIZE_MB: 100,
  ALLOWED_IMAGE_TYPES: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
  ALLOWED_VIDEO_TYPES: ['mp4', 'webm'],
  ALLOWED_AUDIO_TYPES: ['mp3', 'wav', 'flac'],
  MAX_IMAGES_PER_NFT: 5,
} as const

// ============================================
// PAGINATION
// ============================================
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 12,
  PAGE_SIZE_OPTIONS: [12, 24, 48, 96],
} as const

// ============================================
// SUPPORTED CURRENCIES
// ============================================
export const CURRENCIES = ['SOL', 'USD'] as const
export type Currency = typeof CURRENCIES[number]

// ============================================
// SUPPORTED WALLETS
// ============================================
export const SUPPORTED_WALLETS = [
  { id: 'phantom', name: 'Phantom', icon: '👻' },
  { id: 'solflare', name: 'Solflare', icon: '🔥' },
] as const

// ============================================
// SOLANA NETWORK
// ============================================
export const SOLANA_CONFIG = {
  NETWORK: 'devnet', // 'devnet' | 'mainnet-beta'
  RPC_URL: 'https://api.devnet.solana.com',
  EXPLORER_URL: 'https://explorer.solana.com',
} as const

// ============================================
// THEME COLORS (Shared between projects)
// ============================================
export const THEME_COLORS = {
  primary: '#D91A85',
  primaryLight: '#E91E8F',
  primaryDark: '#B81570',
  secondary: '#00D4FF',
  secondaryLight: '#33DDFF',
  secondaryDark: '#00B8E6',
  accent: {
    purple: '#8B5CF6',
    gold: '#FFD700',
    orange: '#FFA500',
  },
  dark: {
    DEFAULT: '#0a0a0a',
    100: '#1a1a1a',
    200: '#2a2a2a',
    300: '#3a3a3a',
    400: '#4a4a4a',
  },
  status: {
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
  },
} as const

// ============================================
// API ENDPOINTS (for backend integration)
// ============================================
export const API_ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',
  LOGOUT: '/auth/logout',
  REGISTER: '/auth/register',
  VERIFY_WALLET: '/auth/verify-wallet',

  // Users
  USERS: '/users',
  USER_PROFILE: '/users/profile',

  // NFTs
  NFTS: '/nfts',
  NFT_MINT: '/nfts/mint',
  NFT_LIST: '/nfts/list',

  // Auctions
  AUCTIONS: '/auctions',
  AUCTION_BID: '/auctions/bid',

  // Orders
  ORDERS: '/orders',

  // Grants
  GRANTS: '/grants',
  GRANT_VOTE: '/grants/vote',
  GRANT_APPLY: '/grants/apply',

  // Staking
  STAKING: '/staking',
  STAKE: '/staking/stake',
  UNSTAKE: '/staking/unstake',

  // Tokens
  TOKENS: '/tokens',
  TOKEN_BUY: '/tokens/buy',

  // Transactions
  TRANSACTIONS: '/transactions',

  // Admin
  ADMIN_STATS: '/admin/stats',
  ADMIN_USERS: '/admin/users',
  ADMIN_NFTS: '/admin/nfts',
  ADMIN_ORDERS: '/admin/orders',
  ADMIN_DISPUTES: '/admin/disputes',
  ADMIN_REPORTS: '/admin/reports',
  ADMIN_GRANTS: '/admin/grants',
  ADMIN_WALLETS: '/admin/wallets',
} as const
