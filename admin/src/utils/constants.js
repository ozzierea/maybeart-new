// Status options for filters
export const STATUS_OPTIONS = {
  NFT: [
    { value: 'all', label: 'All Status' },
    { value: 'active', label: 'Active' },
    { value: 'pending', label: 'Pending' },
    { value: 'hidden', label: 'Hidden' },
    { value: 'rejected', label: 'Rejected' },
  ],
  USER: [
    { value: 'all', label: 'All Status' },
    { value: 'active', label: 'Active' },
    { value: 'pending', label: 'Pending' },
    { value: 'banned', label: 'Banned' },
    { value: 'suspended', label: 'Suspended' },
  ],
  ORDER: [
    { value: 'all', label: 'All Status' },
    { value: 'pending', label: 'Pending' },
    { value: 'processing', label: 'Processing' },
    { value: 'shipped', label: 'Shipped' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'disputed', label: 'Disputed' },
  ],
  GRANT: [
    { value: 'all', label: 'All Status' },
    { value: 'submitted', label: 'Submitted' },
    { value: 'under review', label: 'Under Review' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'funded', label: 'Funded' },
  ],
  AUCTION: [
    { value: 'all', label: 'All Status' },
    { value: 'active', label: 'Active' },
    { value: 'ending soon', label: 'Ending Soon' },
    { value: 'ended', label: 'Ended' },
    { value: 'cancelled', label: 'Cancelled' },
  ],
}

// NFT Types
export const NFT_TYPES = [
  { value: 'all', label: 'All Types' },
  { value: 'digital', label: 'Digital' },
  { value: 'physical', label: 'Physical' },
]

// NFT Categories
export const NFT_CATEGORIES = [
  { value: 'all', label: 'All Categories' },
  { value: 'digital-art', label: 'Digital Art' },
  { value: 'painting', label: 'Painting' },
  { value: 'photography', label: 'Photography' },
  { value: '3d-art', label: '3D Art' },
  { value: 'sculpture', label: 'Sculpture' },
  { value: 'illustration', label: 'Illustration' },
  { value: 'generative', label: 'Generative Art' },
  { value: 'other', label: 'Other' },
]

// User roles
export const USER_ROLES = [
  { value: 'all', label: 'All Roles' },
  { value: 'collector', label: 'Collector' },
  { value: 'artist', label: 'Artist' },
  { value: 'verified-artist', label: 'Verified Artist' },
]

// Items per page options
export const ITEMS_PER_PAGE_OPTIONS = [10, 25, 50, 100]

// Sidebar menu items
export const SIDEBAR_MENU = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'LayoutDashboard',
    path: '/dashboard',
  },
  {
    id: 'nfts',
    label: 'NFT Management',
    icon: 'Image',
    path: '/nfts',
    badge: 'count',
  },
  {
    id: 'users',
    label: 'User Management',
    icon: 'Users',
    path: '/users',
    badge: 'count',
  },
  {
    id: 'orders',
    label: 'Order Management',
    icon: 'Package',
    path: '/orders',
    badge: 'pending',
  },
  {
    id: 'moderation',
    label: 'Content Moderation',
    icon: 'Shield',
    path: '/moderation',
    badge: 'flagged',
  },
  {
    id: 'grants',
    label: 'Grant Management',
    icon: 'Award',
    path: '/grants',
    badge: 'pending',
  },
  {
    id: 'auctions',
    label: 'Auction Management',
    icon: 'Gavel',
    path: '/auctions',
    badge: 'active',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: 'BarChart3',
    path: '/analytics',
  },
  {
    id: 'transactions',
    label: 'Transactions',
    icon: 'ArrowLeftRight',
    path: '/transactions',
  },
]

// Report reasons
export const REPORT_REASONS = [
  'Copyright infringement',
  'Inappropriate content',
  'Spam or scam',
  'Misleading information',
  'Harassment',
  'Other',
]

// Transaction types
export const TRANSACTION_TYPES = [
  { value: 'all', label: 'All Types' },
  { value: 'sale', label: 'Sale' },
  { value: 'auction', label: 'Auction' },
  { value: 'grant', label: 'Grant Payout' },
  { value: 'refund', label: 'Refund' },
  { value: 'royalty', label: 'Royalty' },
]
