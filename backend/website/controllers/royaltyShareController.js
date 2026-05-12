const NFT = require('../models/NFT')
const RoyaltyShare = require('../models/RoyaltyShare')
const User = require('../models/User')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination } = require('../../utils/helpers')
const { FEE_DISTRIBUTION, ROYALTY_SHARES } = require('../../utils/constants')

/**
 * @desc    Purchase royalty shares for a music NFT
 * @route   POST /api/royalty-shares/purchase
 * @access  Private
 */
const purchaseShares = asyncHandler(async (req, res, next) => {
  const { nftId, shares, txSignature } = req.body

  if (!nftId || !shares || shares < 1) {
    return next(new ApiError('NFT ID and number of shares (min 1) are required', 400))
  }

  // Get the NFT
  const nft = await NFT.findById(nftId).populate('creator', 'displayName walletAddress')

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  if (!nft.isMusic || !nft.hasRoyaltyShares) {
    return next(new ApiError('This NFT does not have royalty shares available', 400))
  }

  if (!nft.isActive || !nft.isListed) {
    return next(new ApiError('This NFT is not available', 400))
  }

  // Cannot buy your own shares
  if (nft.creator._id.toString() === req.user.id) {
    return next(new ApiError('Cannot purchase royalty shares of your own music', 400))
  }

  // Check available shares
  const sharesAvailable = nft.royaltyShareConfig.sharesAvailable
  if (shares > sharesAvailable) {
    return next(new ApiError(`Only ${sharesAvailable} shares available (requested ${shares})`, 400))
  }

  const pricePerShare = nft.royaltyShareConfig.pricePerShare
  const totalPrice = parseFloat((pricePerShare * shares).toFixed(6))
  const percentOwned = shares * ROYALTY_SHARES.SHARE_INCREMENT

  // Create royalty share record
  const royaltyShare = await RoyaltyShare.create({
    nft: nftId,
    owner: req.user.id,
    seller: nft.creator._id || nft.creator,
    shares,
    percentOwned,
    pricePerShare,
    totalPrice,
    txSignature: txSignature || '',
  })

  // Update NFT share counts
  nft.royaltyShareConfig.sharesAvailable -= shares
  nft.royaltyShareConfig.sharesSold += shares

  // Add transaction to NFT history
  nft.transactionHistory.push({
    from: nft.creator._id || nft.creator,
    to: req.user.id,
    price: totalPrice,
    transactionType: 'sale',
    txSignature: txSignature || '',
    transactionDate: new Date(),
  })

  await nft.save()

  // Log the sale
  const sellerEarnings = parseFloat((totalPrice * FEE_DISTRIBUTION.SELLER).toFixed(6))
  console.log('\n==============================================')
  console.log('     ROYALTY SHARE PURCHASE')
  console.log('==============================================')
  console.log(`NFT:          "${nft.title}"`)
  console.log(`Shares:       ${shares} (${percentOwned}% royalty rights)`)
  console.log(`Price/Share:  ${pricePerShare} SOL`)
  console.log(`Total:        ${totalPrice} SOL`)
  console.log(`Seller (75%): ${sellerEarnings} SOL → ${nft.creator?.walletAddress || 'unknown'}`)
  console.log(`Buyer:        ${req.user.displayName || req.user._id}`)
  console.log(`TX:           ${txSignature || 'N/A'}`)
  console.log('==============================================\n')

  // Populate for response
  await royaltyShare.populate('owner', 'displayName walletAddress avatar')
  await royaltyShare.populate('seller', 'displayName walletAddress avatar')

  return successResponse(res, royaltyShare, `Successfully purchased ${shares} royalty share(s) (${percentOwned}%)`, 201)
})

/**
 * @desc    Get all royalty shares for a specific NFT
 * @route   GET /api/royalty-shares/nft/:nftId
 * @access  Public
 */
const getSharesByNFT = asyncHandler(async (req, res, next) => {
  const { nftId } = req.params

  const shares = await RoyaltyShare.find({ nft: nftId, status: 'active' })
    .populate('owner', 'displayName walletAddress avatar')
    .populate('seller', 'displayName walletAddress avatar')
    .sort({ createdAt: -1 })

  // Aggregate ownership
  const ownershipMap = {}
  shares.forEach((s) => {
    const ownerId = s.owner._id.toString()
    if (!ownershipMap[ownerId]) {
      ownershipMap[ownerId] = {
        owner: s.owner,
        totalShares: 0,
        totalPercent: 0,
        totalInvested: 0,
      }
    }
    ownershipMap[ownerId].totalShares += s.shares
    ownershipMap[ownerId].totalPercent += s.percentOwned
    ownershipMap[ownerId].totalInvested += s.totalPrice
  })

  return successResponse(res, {
    shares,
    ownership: Object.values(ownershipMap),
    totalSharesSold: shares.reduce((acc, s) => acc + s.shares, 0),
  })
})

/**
 * @desc    Get my royalty shares (all music I own shares of)
 * @route   GET /api/royalty-shares/me
 * @access  Private
 */
const getMyShares = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20 } = req.query

  const filter = { owner: req.user.id, status: 'active' }
  const total = await RoyaltyShare.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const shares = await RoyaltyShare.find(filter)
    .populate({
      path: 'nft',
      select: 'title image audioFile isMusic category price royaltyShareConfig creator',
      populate: { path: 'creator', select: 'displayName walletAddress avatar' },
    })
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  return paginatedResponse(res, shares, pagination, 'My royalty shares retrieved')
})

/**
 * @desc    Complete a royalty share purchase (called after SOL payment confirmed)
 * @route   POST /api/royalty-shares/purchase/:id/complete
 * @access  Private
 */
const completePurchase = asyncHandler(async (req, res, next) => {
  const { txSignature } = req.body
  const share = await RoyaltyShare.findById(req.params.id)

  if (!share) {
    return next(new ApiError('Royalty share not found', 404))
  }

  if (share.owner.toString() !== req.user.id) {
    return next(new ApiError('Not authorized', 403))
  }

  share.txSignature = txSignature
  await share.save()

  return successResponse(res, share, 'Purchase completed')
})

/**
 * @desc    Distribute royalty earnings to share holders when a music NFT is sold
 * @param   {Object} nft - The NFT document (populated with creator)
 * @param   {Number} salePrice - The sale price in SOL
 * @param   {String} txSignature - The sale transaction signature
 * @returns {Object} Distribution summary
 */
const distributeRoyalties = async (nft, salePrice, txSignature) => {
  try {
    // Only for music NFTs with sold shares
    if (!nft.isMusic || !nft.hasRoyaltyShares) return null
    if (!nft.royaltyShareConfig || nft.royaltyShareConfig.sharesSold <= 0) return null

    const royaltyPercent = nft.royaltyPercent || 5
    const totalRoyaltyPool = parseFloat((salePrice * royaltyPercent / 100).toFixed(6))

    if (totalRoyaltyPool <= 0) return null

    // Find all active share holders for this NFT
    const activeShares = await RoyaltyShare.find({
      nft: nft._id,
      status: 'active',
    }).populate('owner', 'displayName walletAddress')

    if (activeShares.length === 0) return null

    // Calculate total percentage sold
    const totalPercentSold = activeShares.reduce((sum, s) => sum + s.percentOwned, 0)

    const distributions = []

    for (const share of activeShares) {
      // Each holder gets their proportional share of the royalty pool
      // e.g. if they own 20% of 50% total sold, they get (20/50) * pool
      const holderShare = parseFloat(
        (totalRoyaltyPool * (share.percentOwned / totalPercentSold)).toFixed(6)
      )

      if (holderShare > 0) {
        // Add to earnings history
        share.earningsHistory.push({
          amount: holderShare,
          salePrice,
          royaltyPercent,
          fromSale: txSignature || '',
          distributedAt: new Date(),
        })
        share.totalEarnings = parseFloat(
          ((share.totalEarnings || 0) + holderShare).toFixed(6)
        )
        await share.save()

        distributions.push({
          owner: share.owner?.displayName || share.owner?._id,
          walletAddress: share.owner?.walletAddress || 'unknown',
          shares: share.shares,
          percentOwned: share.percentOwned,
          earned: holderShare,
        })
      }
    }

    // Log distribution
    console.log('\n==============================================')
    console.log('     ROYALTY DISTRIBUTION')
    console.log('==============================================')
    console.log(`NFT:            "${nft.title}"`)
    console.log(`Sale Price:     ${salePrice} SOL`)
    console.log(`Royalty %:      ${royaltyPercent}%`)
    console.log(`Royalty Pool:   ${totalRoyaltyPool} SOL`)
    console.log(`Share Holders:  ${distributions.length}`)
    console.log('----------------------------------------------')
    distributions.forEach((d) => {
      console.log(`  ${d.owner} (${d.percentOwned}%): +${d.earned} SOL → ${d.walletAddress}`)
    })
    console.log('==============================================\n')

    return {
      totalRoyaltyPool,
      royaltyPercent,
      distributions,
    }
  } catch (error) {
    console.error('Royalty distribution error:', error.message)
    return null
  }
}

/**
 * @desc    Get royalty earnings summary for the current user
 * @route   GET /api/royalty-shares/earnings
 * @access  Private
 */
const getMyEarnings = asyncHandler(async (req, res, next) => {
  const shares = await RoyaltyShare.find({ owner: req.user.id, status: 'active' })
    .populate({
      path: 'nft',
      select: 'title image audioFile isMusic category price royaltyShareConfig royaltyPercent creator',
      populate: { path: 'creator', select: 'displayName walletAddress avatar' },
    })
    .sort({ createdAt: -1 })

  const totalEarnings = shares.reduce((sum, s) => sum + (s.totalEarnings || 0), 0)
  const totalShares = shares.reduce((sum, s) => sum + s.shares, 0)
  const totalInvested = shares.reduce((sum, s) => sum + s.totalPrice, 0)

  // Aggregate all earnings history across shares
  const allEarningsHistory = []
  shares.forEach((s) => {
    if (s.earningsHistory && s.earningsHistory.length > 0) {
      s.earningsHistory.forEach((eh) => {
        allEarningsHistory.push({
          nftTitle: s.nft?.title || 'Unknown',
          nftImage: s.nft?.image || '',
          amount: eh.amount,
          salePrice: eh.salePrice,
          royaltyPercent: eh.royaltyPercent,
          fromSale: eh.fromSale,
          distributedAt: eh.distributedAt,
        })
      })
    }
  })

  // Sort earnings by date (newest first)
  allEarningsHistory.sort((a, b) => new Date(b.distributedAt) - new Date(a.distributedAt))

  return successResponse(res, {
    shares,
    summary: {
      totalEarnings: parseFloat(totalEarnings.toFixed(6)),
      totalShares,
      totalInvested: parseFloat(totalInvested.toFixed(6)),
      uniqueNFTs: new Set(shares.map((s) => s.nft?._id?.toString())).size,
    },
    earningsHistory: allEarningsHistory,
  })
})

module.exports = {
  purchaseShares,
  getSharesByNFT,
  getMyShares,
  completePurchase,
  distributeRoyalties,
  getMyEarnings,
}
