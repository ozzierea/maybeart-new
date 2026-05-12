const User = require('../../website/models/User')
const NFT = require('../../website/models/NFT')
const Auction = require('../../website/models/Auction')
const Bid = require('../../website/models/Bid')
const { Stake } = require('../../website/models/Stake')
const TokenPurchase = require('../../website/models/TokenPurchase')
const { GrantRound, GrantApplication } = require('../../website/models/Grant')
const { Order } = require('../../website/models/Order')
const Listing = require('../../website/models/Listing')
const { Admin } = require('../models/Admin')
const { asyncHandler } = require('../../middleware/errorHandler')
const { successResponse } = require('../../utils/helpers')

/**
 * @desc    Get dashboard overview stats
 * @route   GET /api/admin/dashboard
 * @access  Private (Admin)
 */
const getDashboardStats = asyncHandler(async (req, res, next) => {
  // Run all counts in parallel for performance
  const [
    totalUsers,
    totalArtists,
    totalNFTs,
    activeNFTs,
    totalAuctions,
    activeAuctions,
    totalBids,
    totalOrders,
    totalListings,
    activeListings,
    totalStakes,
    totalTokenPurchases,
    totalGrantRounds,
    totalGrantApplications,
    totalAdmins,
    // New users this month
    newUsersThisMonth,
    // New NFTs this month
    newNFTsThisMonth,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'artist' }),
    NFT.countDocuments(),
    NFT.countDocuments({ isActive: true }),
    Auction.countDocuments(),
    Auction.countDocuments({ status: 'active' }),
    Bid.countDocuments(),
    Order.countDocuments(),
    Listing.countDocuments(),
    Listing.countDocuments({ status: 'active' }),
    Stake.countDocuments(),
    TokenPurchase.countDocuments(),
    GrantRound.countDocuments(),
    GrantApplication.countDocuments(),
    Admin.countDocuments(),
    // This month's new users
    User.countDocuments({
      createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
    }),
    // This month's new NFTs
    NFT.countDocuments({
      createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
    }),
  ])

  // Revenue stats
  const [orderRevenue, listingRevenue, tokenRevenue] = await Promise.all([
    Order.aggregate([
      { $match: { status: { $in: ['delivered', 'shipped'] } } },
      { $group: { _id: null, total: { $sum: '$price' } } },
    ]),
    Listing.aggregate([
      { $match: { status: 'sold' } },
      { $group: { _id: null, total: { $sum: '$price' } } },
    ]),
    TokenPurchase.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$totalCost' } } },
    ]),
  ])

  const stats = {
    users: {
      total: totalUsers,
      artists: totalArtists,
      collectors: totalUsers - totalArtists,
      newThisMonth: newUsersThisMonth,
    },
    nfts: {
      total: totalNFTs,
      active: activeNFTs,
      newThisMonth: newNFTsThisMonth,
    },
    auctions: {
      total: totalAuctions,
      active: activeAuctions,
      totalBids: totalBids,
    },
    orders: {
      total: totalOrders,
    },
    listings: {
      total: totalListings,
      active: activeListings,
    },
    staking: {
      totalStakers: totalStakes,
    },
    tokens: {
      totalPurchases: totalTokenPurchases,
    },
    grants: {
      totalRounds: totalGrantRounds,
      totalApplications: totalGrantApplications,
    },
    revenue: {
      orderSales: orderRevenue[0]?.total || 0,
      listingSales: listingRevenue[0]?.total || 0,
      tokenSales: tokenRevenue[0]?.total || 0,
      total: (orderRevenue[0]?.total || 0) + (listingRevenue[0]?.total || 0) + (tokenRevenue[0]?.total || 0),
    },
    admins: totalAdmins,
  }

  return successResponse(res, stats, 'Dashboard stats retrieved')
})

/**
 * @desc    Get recent activity (latest users, NFTs, orders)
 * @route   GET /api/admin/dashboard/recent
 * @access  Private (Admin)
 */
const getRecentActivity = asyncHandler(async (req, res, next) => {
  const [recentUsers, recentNFTs, recentOrders, recentAuctions, recentListings] = await Promise.all([
    User.find()
      .select('displayName walletAddress role createdAt avatar')
      .sort({ createdAt: -1 })
      .limit(10),

    NFT.find()
      .select('title image category type price creator createdAt')
      .populate('creator', 'displayName')
      .sort({ createdAt: -1 })
      .limit(10),

    Order.find()
      .select('orderNumber status price buyer seller createdAt')
      .populate('buyer', 'displayName')
      .populate('seller', 'displayName')
      .sort({ createdAt: -1 })
      .limit(10),

    Auction.find()
      .select('nft status currentBid startTime endTime createdAt')
      .populate('nft', 'title image')
      .sort({ createdAt: -1 })
      .limit(10),

    Listing.find()
      .select('nft status price seller createdAt')
      .populate('nft', 'title image')
      .populate('seller', 'displayName')
      .sort({ createdAt: -1 })
      .limit(10),
  ])

  return successResponse(res, {
    recentUsers,
    recentNFTs,
    recentOrders,
    recentAuctions,
    recentListings,
  }, 'Recent activity retrieved')
})

/**
 * @desc    Get chart data (users/NFTs growth over time)
 * @route   GET /api/admin/dashboard/charts
 * @access  Private (Admin)
 */
const getChartData = asyncHandler(async (req, res, next) => {
  const { period = '30' } = req.query
  const days = parseInt(period)

  const startDate = new Date()
  startDate.setDate(startDate.getDate() - days)

  // Users growth per day
  const usersGrowth = await User.aggregate([
    { $match: { createdAt: { $gte: startDate } } },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ])

  // NFTs growth per day
  const nftsGrowth = await NFT.aggregate([
    { $match: { createdAt: { $gte: startDate } } },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ])

  // Revenue per day (from orders + listings)
  const revenueGrowth = await Order.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate },
        status: { $in: ['delivered', 'shipped', 'processing'] },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
        },
        total: { $sum: '$price' },
      },
    },
    { $sort: { _id: 1 } },
  ])

  return successResponse(res, {
    usersGrowth,
    nftsGrowth,
    revenueGrowth,
    period: days,
  }, 'Chart data retrieved')
})

module.exports = {
  getDashboardStats,
  getRecentActivity,
  getChartData,
}
