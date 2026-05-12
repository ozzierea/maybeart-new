/**
 * MaybeArt Platform Types
 * Shared TypeScript interfaces between Main Site and Admin Panel
 */

import {
  NFTCategory,
  NFTType,
  OrderStatus,
  AuctionStatus,
  DisputeCategory,
  DisputeStatus,
  DisputeResolution,
  UserRole,
  KYCStatus,
  Currency,
} from '../constants'

// ============================================
// BASE TYPES
// ============================================
export interface Timestamps {
  createdAt: string
  updatedAt: string
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
  error?: string
  pagination?: Pagination
}

// ============================================
// USER
// ============================================
export interface User extends Timestamps {
  id: string
  name: string
  username: string
  email: string
  avatar: string
  bio?: string
  role: UserRole
  walletAddress: string
  isVerified: boolean
  kycStatus: KYCStatus
  socialLinks?: {
    twitter?: string
    instagram?: string
    website?: string
  }
  stats?: UserStats
}

export interface UserStats {
  totalNFTs: number
  totalSales: number
  totalSalesValue: number
  totalBids: number
  followersCount: number
  followingCount: number
}

export interface AdminUser extends User {
  isBanned: boolean
  isSuspended: boolean
  suspendedUntil?: string
  banReason?: string
  lastLoginAt: string
  loginCount: number
  reportCount: number
  disputeCount: number
}

// ============================================
// NFT
// ============================================
export interface NFT extends Timestamps {
  id: string
  title: string
  description: string
  image: string
  images?: string[] // Multiple images for physical art
  type: NFTType
  category: NFTCategory
  price: number
  currency: Currency
  creator: User
  owner: User
  tokenId?: string // On-chain token ID
  mintAddress?: string // Solana mint address
  metadataUri?: string // IPFS/Arweave URI
  royaltyPercentage: number
  status: 'draft' | 'pending' | 'listed' | 'sold' | 'unlisted'
  isApproved: boolean
  isFeatured: boolean
  views: number
  likes: number
  attributes?: NFTAttribute[]
  collection?: Collection
  collectionId?: string
}

export interface NFTAttribute {
  trait_type: string
  value: string | number
}

// ============================================
// COLLECTION
// ============================================
export interface Collection extends Timestamps {
  id: string
  name: string
  description: string
  image: string
  bannerImage?: string
  creator: User
  nfts: NFT[]
  nftCount: number
  floorPrice: number
  totalVolume: number
  isVerified: boolean
  isFeatured: boolean
}

// ============================================
// AUCTION
// ============================================
export interface Auction extends Timestamps {
  id: string
  nft: NFT
  seller: User
  startingBid: number
  currentBid: number
  reservePrice: number
  minBidIncrement: number
  currency: Currency
  startTime: string
  endTime: string
  status: AuctionStatus
  bids: Bid[]
  bidCount: number
  winner?: User
  isFeatured: boolean
  hasReserveMet: boolean
}

export interface Bid extends Timestamps {
  id: string
  auctionId: string
  bidder: User
  amount: number
  currency: Currency
  isWinning: boolean
  transactionHash?: string
}

// ============================================
// ORDER
// ============================================
export interface Order extends Timestamps {
  id: string
  orderNumber: string
  type: NFTType
  status: OrderStatus
  paymentStatus: 'pending' | 'paid' | 'held' | 'released' | 'refunded'
  buyer: User
  seller: User
  items: OrderItem[]
  subtotal: number
  shippingCost: number
  platformFee: number
  tax: number
  total: number
  currency: Currency
  shipping?: ShippingInfo
  transaction?: TransactionInfo
  dispute?: Dispute
  notes?: string
}

export interface OrderItem {
  id: string
  nft: NFT
  price: number
  currency: Currency
  quantity: number
}

export interface ShippingInfo {
  method: string
  carrier?: string
  trackingNumber?: string
  estimatedDelivery?: string
  shippedAt?: string
  deliveredAt?: string
  address: ShippingAddress
}

export interface ShippingAddress {
  name: string
  street: string
  city: string
  state: string
  zip: string
  country: string
  phone?: string
}

// ============================================
// TRANSACTION
// ============================================
export interface Transaction extends Timestamps {
  id: string
  type: 'sale' | 'purchase' | 'mint' | 'royalty' | 'payout' | 'refund' | 'deposit' | 'withdrawal' | 'stake' | 'unstake'
  status: 'pending' | 'processing' | 'completed' | 'failed'
  from: string // wallet address or user name
  to: string
  amount: number
  fee: number
  currency: Currency
  transactionHash?: string
  orderId?: string
  nftId?: string
  auctionId?: string
  description?: string
}

export interface TransactionInfo {
  id: string
  hash: string
  method: 'crypto' | 'card'
  wallet?: string
  last4?: string
  refundedAt?: string
}

// ============================================
// DISPUTE
// ============================================
export interface Dispute extends Timestamps {
  id: string
  orderId: string
  order: Order
  reason: string
  description: string
  category: DisputeCategory
  status: DisputeStatus
  priority: 'low' | 'medium' | 'high'
  buyer: User
  seller: User
  item: NFT
  amount: number
  currency: Currency
  evidence: DisputeEvidence[]
  messages: DisputeMessage[]
  timeline: DisputeTimelineItem[]
  resolution?: DisputeResolution
  resolvedAt?: string
  adminNotes?: string
}

export interface DisputeEvidence {
  id: string
  type: 'screenshot' | 'document' | 'video' | 'other'
  from: 'buyer' | 'seller' | 'admin'
  description: string
  url: string
  createdAt: string
}

export interface DisputeMessage {
  id: string
  from: 'buyer' | 'seller' | 'admin'
  name: string
  avatar?: string
  message: string
  createdAt: string
}

export interface DisputeTimelineItem {
  action: string
  date: string
}

// ============================================
// GRANT
// ============================================
export interface Grant extends Timestamps {
  id: string
  title: string
  description: string
  type: 'emerging_artist' | 'research' | 'experimental' | 'community'
  status: 'active' | 'upcoming' | 'paused' | 'completed'
  targetAmount: number
  currentAmount: number
  currency: Currency
  startDate: string
  endDate: string
  applicants: GrantApplicant[]
  winner?: GrantApplicant
  votingEnabled: boolean
  totalVotes: number
}

export interface GrantApplicant extends Timestamps {
  id: string
  grantId: string
  artist: User
  projectTitle: string
  projectDescription: string
  requestedAmount: number
  portfolio?: string
  votes: number
  rank?: number
  isWinner: boolean
}

// ============================================
// STAKING
// ============================================
export interface StakingInfo {
  userId: string
  stakedAmount: number
  availableAmount: number
  votingPower: number
  stakedAt?: string
  rewards: number
}

// ============================================
// REPORT (Content Moderation)
// ============================================
export interface Report extends Timestamps {
  id: string
  type: 'nft' | 'user' | 'comment' | 'collection'
  targetId: string
  target: NFT | User | Collection
  reporter: User
  reason: string
  description: string
  priority: 'low' | 'medium' | 'high'
  status: 'pending' | 'investigating' | 'resolved' | 'dismissed'
  resolution?: string
  adminNotes?: string
  resolvedBy?: User
  resolvedAt?: string
}

// ============================================
// PLATFORM WALLET
// ============================================
export interface PlatformWallet {
  id: string
  name: string
  description: string
  address: string
  balance: number
  balanceSOL: number
  percentage: number
  currency: Currency
  transactions: Transaction[]
}

// ============================================
// DASHBOARD STATS (Admin)
// ============================================
export interface DashboardStats {
  totalNFTs: number
  totalUsers: number
  totalSales: number
  totalVolume: number
  activeAuctions: number
  pendingOrders: number
  flaggedContent: number
  grantFundBalance: number
  stakedTokens: number
  recentActivity: ActivityLog[]
}

// ============================================
// ACTIVITY LOG
// ============================================
export interface ActivityLog extends Timestamps {
  id: string
  type: string
  action: string
  description: string
  user?: User
  targetType?: string
  targetId?: string
  metadata?: Record<string, unknown>
  ipAddress?: string
}

// ============================================
// NOTIFICATION
// ============================================
export interface Notification extends Timestamps {
  id: string
  userId: string
  type: 'order' | 'bid' | 'sale' | 'auction' | 'grant' | 'system'
  title: string
  message: string
  isRead: boolean
  link?: string
  metadata?: Record<string, unknown>
}

// ============================================
// ANALYTICS
// ============================================
export interface AnalyticsData {
  period: string
  revenue: number
  sales: number
  users: number
  nfts: number
  auctions: number
}

export interface RevenueData {
  date: string
  primary: number
  secondary: number
  fees: number
  total: number
}

export interface UserGrowthData {
  date: string
  newUsers: number
  activeUsers: number
  totalUsers: number
}
