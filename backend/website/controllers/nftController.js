const NFT = require('../models/NFT')
const User = require('../models/User')
const Auction = require('../models/Auction')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse, paginatedResponse, getPagination, deleteFile } = require('../../utils/helpers')
const { NFT_CATEGORIES, NFT_TYPES, COPYRIGHT_TRANSFER, ROYALTY_SHARES } = require('../../utils/constants')
const { distributeRoyalties } = require('./royaltyShareController')
const path = require('path')

// Import blockchain services
let ipfsService, solanaService
try {
  ipfsService = require('../../services/ipfsService')
  solanaService = require('../../services/solanaService')
} catch (error) {
  console.warn('Blockchain services not available:', error.message)
}

/**
 * @desc    Create new artwork listing (no minting - NFT minted when buyer purchases)
 * @route   POST /api/nfts
 * @access  Private (Artist only)
 */
const createNFT = asyncHandler(async (req, res, next) => {
  // Allow both artists and collectors to create listings
  const allowedRoles = ['artist', 'collector', 'user']
  if (!allowedRoles.includes(req.user.role)) {
    // Clean up uploaded files
    if (req.files && Array.isArray(req.files)) {
      req.files.forEach(f => deleteFile(f.path))
    }
    return next(new ApiError('You must be logged in to create artworks', 403))
  }

  // req.files is an array from multer .array('images', 10)
  const uploadedFiles = req.files || []
  if (uploadedFiles.length === 0) {
    return next(new ApiError('Please upload at least one image', 400))
  }

  const {
    title,
    description,
    category,
    type,
    price,
    listingType,
    tags,
    royaltyPercent,
    // Copyright
    copyrightTransfer,
    // Physical details
    width,
    height,
    depth,
    dimensionUnit,
    weightValue,
    weightUnit,
    medium,
    yearCreated,
    shipsFrom,
    shippingInfo,
  } = req.body

  // Parse tags
  const parsedTags = tags
    ? (Array.isArray(tags) ? tags.map(t => t.trim().toLowerCase()) : tags.split(',').map(t => t.trim().toLowerCase()))
    : []

  // Build physical details if type is physical
  let physicalDetails = null
  if (type === 'physical') {
    physicalDetails = {
      dimensions: {
        width: width ? parseFloat(width) : undefined,
        height: height ? parseFloat(height) : undefined,
        depth: depth ? parseFloat(depth) : undefined,
        unit: dimensionUnit || 'cm',
      },
      weight: {
        value: weightValue ? parseFloat(weightValue) : undefined,
        unit: weightUnit || 'kg',
      },
      medium: medium ? medium.trim() : undefined,
      yearCreated: yearCreated ? parseInt(yearCreated) : undefined,
      shipsFrom: shipsFrom ? shipsFrom.trim() : undefined,
      shippingInfo: shippingInfo ? shippingInfo.trim() : undefined,
    }
  }

  // First image is the cover, all images stored in images array
  const allImagePaths = uploadedFiles.map(f => `/uploads/nfts/${f.filename}`)

  // Build NFT object (unminted - will be minted when buyer purchases)
  const nftData = {
    title: title.trim(),
    description: description ? description.trim() : '',
    image: allImagePaths[0],
    images: allImagePaths,
    category,
    type: type || 'digital',
    price: parseFloat(price),
    listingType: listingType || 'fixed',
    creator: req.user.id,
    owner: req.user.id,
    royaltyPercent: royaltyPercent ? parseInt(royaltyPercent) : 5,
    tags: parsedTags,
    copyrightTransfer: copyrightTransfer && Object.values(COPYRIGHT_TRANSFER).includes(copyrightTransfer)
      ? copyrightTransfer
      : COPYRIGHT_TRANSFER.LICENSE_ONLY,
    isMinted: false,
    isListed: true,
  }

  // Add physical details if type is physical
  if (physicalDetails) {
    nftData.physicalDetails = physicalDetails
  }

  // Add initial transaction (listing creation)
  nftData.transactionHistory = [{
    from: null,
    to: req.user.id,
    price: parseFloat(price),
    transactionType: 'mint',
    transactionDate: new Date(),
  }]

  const nft = await NFT.create(nftData)

  // If listing type is auction, auto-create an Auction record
  if (listingType === 'auction') {
    const { startingBid, auctionEndTime, reservePrice } = req.body
    const startTime = new Date()
    const endTime = auctionEndTime ? new Date(auctionEndTime) : new Date(startTime.getTime() + 3 * 24 * 60 * 60 * 1000)

    // Validate end time is in the future
    if (endTime <= startTime) {
      // Fallback: if somehow end time is past, set 3 days from now
      endTime.setTime(startTime.getTime() + 3 * 24 * 60 * 60 * 1000)
    }

    // Calculate smart auto-extend based on auction duration
    // Short auctions (<10min) = 1min extend, medium (<1hr) = 2min, long = 5min
    const durationMs = endTime - startTime
    const durationMinutes = durationMs / 60000
    const smartExtendMinutes = durationMinutes < 10 ? 1 : durationMinutes < 60 ? 2 : 5

    const auction = await Auction.create({
      nft: nft._id,
      seller: req.user.id,
      startingPrice: parseFloat(startingBid || price),
      reservePrice: reservePrice ? parseFloat(reservePrice) : 0,
      minBidIncrement: 0.01,
      startTime,
      endTime,
      autoExtend: true,
      autoExtendMinutes: smartExtendMinutes,
    })

    // Calculate duration for logging (reuse durationMs from above)
    const durationMins = Math.round(durationMs / 60000)
    const durationDisplay = durationMins < 60
      ? `${durationMins} minutes`
      : durationMins < 1440
        ? `${Math.round(durationMins / 60)} hours`
        : `${Math.round(durationMins / 1440)} days`

    console.log(`[AUCTION] Created auction for NFT "${nft.title}"`)
    console.log(`  Starting Price: ${auction.startingPrice} SOL`)
    console.log(`  Reserve Price:  ${auction.reservePrice || 'None'} SOL`)
    console.log(`  Duration:       ${durationDisplay}`)
    console.log(`  Ends at:        ${endTime.toISOString()}`)
  }

  // Update user stats
  await User.findByIdAndUpdate(req.user.id, {
    $inc: { 'stats.nftsCreated': 1 },
  })

  // Populate creator info
  await nft.populate('creator', 'displayName walletAddress avatar')

  return successResponse(res, nft, 'Artwork listed successfully.', 201)
})

/**
 * @desc    Create new Music NFT listing with audio file + cover art
 * @route   POST /api/nfts/music
 * @access  Private (Artist only)
 */
const createMusicNFT = asyncHandler(async (req, res, next) => {
  const allowedRoles = ['artist', 'collector', 'user']
  if (!allowedRoles.includes(req.user.role)) {
    return next(new ApiError('You must be logged in to create artworks', 403))
  }

  // req.files comes from multer .fields() - { image: [...], audio: [...] }
  const imageFile = req.files?.image?.[0]
  const audioFile = req.files?.audio?.[0]

  if (!imageFile) {
    if (audioFile) deleteFile(audioFile.path)
    return next(new ApiError('Please upload a cover art image', 400))
  }

  if (!audioFile) {
    if (imageFile) deleteFile(imageFile.path)
    return next(new ApiError('Please upload an audio file', 400))
  }

  const {
    title,
    description,
    category,
    price,
    listingType,
    tags,
    royaltyPercent,
    copyrightTransfer,
    // Music specific
    genre,
    duration,
    bpm,
    // Royalty shares
    hasRoyaltyShares,
    pricePerShare,
    sharesToSell,
    // Auction fields
    startingBid,
    auctionEndTime,
    reservePrice,
  } = req.body

  const parsedTags = tags
    ? (Array.isArray(tags) ? tags.map(t => t.trim().toLowerCase()) : tags.split(',').map(t => t.trim().toLowerCase()))
    : []

  // Add 'music' tag if not present
  if (!parsedTags.includes('music')) {
    parsedTags.push('music')
  }

  // Build NFT data
  const nftData = {
    title: title.trim(),
    description: description ? description.trim() : '',
    image: `/uploads/nfts/${imageFile.filename}`,
    audioFile: `/uploads/music/${audioFile.filename}`,
    isMusic: true,
    category: category || 'Music',
    type: 'digital',  // Music is always digital
    price: parseFloat(price || 0),
    listingType: listingType || 'fixed',
    creator: req.user.id,
    owner: req.user.id,
    royaltyPercent: royaltyPercent ? parseInt(royaltyPercent) : 5,
    tags: parsedTags,
    copyrightTransfer: copyrightTransfer && Object.values(COPYRIGHT_TRANSFER).includes(copyrightTransfer)
      ? copyrightTransfer
      : COPYRIGHT_TRANSFER.LICENSE_ONLY,
    isMinted: false,
    isListed: true,
    musicDetails: {
      genre: genre ? genre.trim() : '',
      duration: duration ? parseFloat(duration) : 0,
      bpm: bpm ? parseInt(bpm) : 0,
    },
  }

  // Configure royalty shares if enabled
  const enableShares = hasRoyaltyShares === 'true' || hasRoyaltyShares === true
  if (enableShares) {
    const sharesToSellNum = sharesToSell ? parseInt(sharesToSell) : ROYALTY_SHARES.TOTAL_SHARES
    const clampedShares = Math.min(Math.max(sharesToSellNum, 1), ROYALTY_SHARES.TOTAL_SHARES)

    nftData.hasRoyaltyShares = true
    nftData.royaltyShareConfig = {
      totalShares: ROYALTY_SHARES.TOTAL_SHARES,
      shareIncrement: ROYALTY_SHARES.SHARE_INCREMENT,
      pricePerShare: pricePerShare ? parseFloat(pricePerShare) : 0.1,
      sharesAvailable: clampedShares,
      sharesSold: 0,
    }
  }

  // Add initial transaction
  nftData.transactionHistory = [{
    from: null,
    to: req.user.id,
    price: parseFloat(price || 0),
    transactionType: 'mint',
    transactionDate: new Date(),
  }]

  const nft = await NFT.create(nftData)

  // If listing type is auction, auto-create an Auction record
  if (listingType === 'auction') {
    const startTime = new Date()
    let endTime = auctionEndTime ? new Date(auctionEndTime) : new Date(startTime.getTime() + 3 * 24 * 60 * 60 * 1000)
    if (endTime <= startTime) {
      endTime = new Date(startTime.getTime() + 3 * 24 * 60 * 60 * 1000)
    }
    const durationMs = endTime - startTime
    const durationMinutes = durationMs / 60000
    const smartExtendMinutes = durationMinutes < 10 ? 1 : durationMinutes < 60 ? 2 : 5

    await Auction.create({
      nft: nft._id,
      seller: req.user.id,
      startingPrice: parseFloat(startingBid || price),
      reservePrice: reservePrice ? parseFloat(reservePrice) : 0,
      minBidIncrement: 0.01,
      startTime,
      endTime,
      autoExtend: true,
      autoExtendMinutes: smartExtendMinutes,
    })
  }

  // Update user stats
  await User.findByIdAndUpdate(req.user.id, {
    $inc: { 'stats.nftsCreated': 1 },
  })

  await nft.populate('creator', 'displayName walletAddress avatar')

  console.log(`[MUSIC NFT] Created "${nft.title}" by ${nft.creator?.displayName}`)
  console.log(`  Audio: ${nft.audioFile}`)
  console.log(`  Royalty Shares: ${enableShares ? 'Yes' : 'No'}`)
  if (enableShares) {
    console.log(`  Shares Available: ${nft.royaltyShareConfig.sharesAvailable} x ${nft.royaltyShareConfig.pricePerShare} SOL`)
  }

  return successResponse(res, nft, 'Music NFT listed successfully.', 201)
})

/**
 * @desc    Confirm NFT minting on blockchain
 * @route   POST /api/nfts/:id/confirm-mint
 * @access  Private (Creator only)
 */
const confirmMint = asyncHandler(async (req, res, next) => {
  const { mintAddress, signature, buyerId, metadataUri, imageUri, audioUri } = req.body

  if (!mintAddress) {
    return next(new ApiError('Mint address is required', 400))
  }

  const nft = await NFT.findById(req.params.id).populate('creator', 'displayName walletAddress')

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  if (nft.mintAddress) {
    return next(new ApiError('NFT already minted on blockchain', 400))
  }

  // Verify the mint on blockchain if service available
  if (solanaService) {
    try {
      const verification = await solanaService.verifyNFT(mintAddress)
      if (!verification.exists) {
        return next(new ApiError('Could not verify NFT on blockchain', 400))
      }
    } catch (error) {
      console.error('Blockchain verification failed:', error.message)
      // Continue anyway - mint address might be valid but verification failed
    }
  }

  // ===== LOG SALE DETAILS TO CONSOLE =====
  const sellerEarnings = parseFloat((nft.price * 0.75).toFixed(6))
  const grantsAmount = parseFloat((nft.price * 0.10).toFixed(6))
  const treasuryAmount = parseFloat((nft.price * 0.05).toFixed(6))
  const operationsAmount = parseFloat((nft.price * 0.10).toFixed(6))
  const sellerWallet = nft.creator?.walletAddress || 'unknown'

  console.log('\n==============================================')
  console.log('          NFT SALE CONFIRMED')
  console.log('==============================================')
  console.log(`NFT:          "${nft.title}"`)
  console.log(`NFT ID:       ${nft._id}`)
  console.log(`Price:        ${nft.price} SOL`)
  console.log(`Mint Address: ${mintAddress}`)
  console.log(`TX Signature: ${signature || 'N/A'}`)
  console.log('----------------------------------------------')
  console.log('  SOL DISTRIBUTION:')
  console.log(`  Seller (75%):     ${sellerEarnings} SOL → ${sellerWallet}`)
  console.log(`  Grants (10%):     ${grantsAmount} SOL → ${process.env.GRANTS_WALLET || 'NOT SET'}`)
  console.log(`  Treasury (5%):    ${treasuryAmount} SOL → ${process.env.TREASURY_WALLET || 'NOT SET'}`)
  console.log(`  Operations (10%): ${operationsAmount} SOL → ${process.env.OPERATIONS_WALLET || 'NOT SET'}`)
  console.log('----------------------------------------------')
  console.log(`Buyer:        ${req.user.displayName || req.user._id} (${buyerId})`)
  console.log(`Seller:       ${nft.creator?.displayName || nft.creator} (${sellerWallet})`)
  if (metadataUri) console.log(`Metadata URI: ${metadataUri}`)
  if (imageUri) console.log(`Image URI:    ${imageUri}`)
  if (audioUri) console.log(`Audio URI:    ${audioUri}`)
  if (nft.isMusic) console.log(`Type:         Music NFT`)
  console.log(`Explorer:     https://explorer.solana.com/address/${mintAddress}?cluster=devnet`)
  console.log(`Time:         ${new Date().toISOString()}`)
  console.log('==============================================\n')

  // Update NFT with blockchain data
  nft.mintAddress = mintAddress
  nft.mintSignature = signature || null
  nft.mintedAt = new Date()
  nft.isMinted = true

  // For physical NFTs, don't mark as sold yet - order creation handles that
  // (otherwise order creation fails with "NFT is not available for purchase")
  if (nft.type !== 'physical') {
    nft.isSold = true
    nft.owner = req.user.id
  }

  // Store IPFS URIs for verification
  if (metadataUri) nft.ipfsMetadataUrl = metadataUri
  if (imageUri) {
    nft.ipfsImageUrl = imageUri
    nft.ipfsImageHttpUrl = imageUri
  }
  if (audioUri) nft.ipfsAudioUrl = audioUri

  // For physical NFTs, only record the mint (not the sale) - sale happens in order creation
  if (nft.type === 'physical') {
    nft.transactionHistory.push({
      from: nft.creator._id || nft.creator,
      to: req.user.id,
      price: nft.price,
      transactionType: 'mint',
      transactionDate: new Date(),
      txSignature: signature,
    })
  } else {
    // Digital NFTs: record sale immediately
    nft.transactionHistory.push({
      from: nft.creator._id || nft.creator,
      to: req.user.id,
      price: nft.price,
      transactionType: 'sale',
      transactionDate: new Date(),
      txSignature: signature,
    })
  }

  await nft.save()

  // Update seller stats (only for digital - physical stats update on order creation)
  if (nft.type !== 'physical') {
    await User.findByIdAndUpdate(nft.creator._id || nft.creator, {
      $inc: {
        'stats.nftsSold': 1,
        'stats.totalEarnings': parseFloat((nft.price * 0.75).toFixed(6)),
      },
    })
  }

  // Distribute royalties to share holders (for music NFTs with sold shares)
  let royaltyDistribution = null
  if (nft.isMusic && nft.hasRoyaltyShares) {
    royaltyDistribution = await distributeRoyalties(nft, nft.price, signature)
  }

  // Populate for response
  await nft.populate('creator', 'displayName walletAddress avatar')

  return successResponse(res, { ...nft.toObject(), royaltyDistribution }, 'NFT minted and purchased successfully')
})

/**
 * @desc    Get mint transaction for NFT (for client-side signing)
 * @route   GET /api/nfts/:id/mint-transaction
 * @access  Private (Creator only)
 */
const getMintTransaction = asyncHandler(async (req, res, next) => {
  const nft = await NFT.findById(req.params.id)

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  if (nft.creator.toString() !== req.user.id) {
    return next(new ApiError('Not authorized', 403))
  }

  if (nft.mintAddress) {
    return next(new ApiError('NFT already minted on blockchain', 400))
  }

  if (!nft.ipfsMetadataUrl) {
    return next(new ApiError('NFT metadata not uploaded to IPFS yet', 400))
  }

  if (!solanaService) {
    return next(new ApiError('Blockchain service not available', 503))
  }

  try {
    const mintData = await solanaService.prepareMintInstruction(
      req.user.walletAddress,
      {
        metadataUri: nft.ipfsMetadataUrl,
        name: nft.title,
        symbol: 'MBART',
        royaltyPercent: nft.royaltyPercent
      }
    )

    return successResponse(res, mintData, 'Mint transaction prepared')
  } catch (error) {
    return next(new ApiError(`Failed to prepare mint transaction: ${error.message}`, 500))
  }
})

/**
 * @desc    Request SOL airdrop (devnet only)
 * @route   POST /api/nfts/airdrop
 * @access  Private
 */
const requestAirdrop = asyncHandler(async (req, res, next) => {
  if (!solanaService) {
    return next(new ApiError('Blockchain service not available', 503))
  }

  if (solanaService.getNetwork() !== 'devnet') {
    return next(new ApiError('Airdrop only available on devnet', 400))
  }

  try {
    const result = await solanaService.requestAirdrop(req.user.walletAddress, 1)
    return successResponse(res, result, `Airdropped ${result.amount} SOL to your wallet`)
  } catch (error) {
    return next(new ApiError(`Airdrop failed: ${error.message}`, 500))
  }
})

/**
 * @desc    Get wallet balance
 * @route   GET /api/nfts/balance/:walletAddress
 * @access  Public
 */
const getWalletBalance = asyncHandler(async (req, res, next) => {
  if (!solanaService) {
    return next(new ApiError('Blockchain service not available', 503))
  }

  try {
    const balance = await solanaService.getWalletBalance(req.params.walletAddress)
    return successResponse(res, {
      balance,
      network: solanaService.getNetwork()
    })
  } catch (error) {
    return next(new ApiError(`Failed to get balance: ${error.message}`, 500))
  }
})

/**
 * @desc    Get all NFTs with filters
 * @route   GET /api/nfts
 * @access  Public
 */
const getAllNFTs = asyncHandler(async (req, res, next) => {
  const {
    page = 1,
    limit = 12,
    category,
    type,
    listingType,
    minPrice,
    maxPrice,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    creator,
    owner,
  } = req.query

  // Build filter - show both for-sale and sold NFTs (sold NFTs build trust)
  const filter = {
    isActive: true,
    isListed: true,
  }

  if (category && NFT_CATEGORIES.includes(category)) {
    filter.category = category
  }

  if (type && NFT_TYPES.includes(type)) {
    filter.type = type
  }

  if (listingType && ['fixed', 'auction'].includes(listingType)) {
    filter.listingType = listingType
  }

  if (minPrice || maxPrice) {
    filter.price = {}
    if (minPrice) filter.price.$gte = parseFloat(minPrice)
    if (maxPrice) filter.price.$lte = parseFloat(maxPrice)
  }

  if (creator) {
    filter.creator = creator
  }

  if (owner) {
    filter.owner = owner
  }

  if (search) {
    filter.$text = { $search: search }
  }

  // Count total
  const total = await NFT.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  // Build sort
  const sort = {}
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1

  // Get NFTs
  const nfts = await NFT.find(filter)
    .populate('creator', 'displayName walletAddress avatar')
    .populate('owner', 'displayName walletAddress avatar')
    .sort(sort)
    .skip(pagination.skip)
    .limit(pagination.perPage)

  // Lazy slug generation: generate slugs for any NFTs missing them
  const needsSlugs = nfts.filter(n => !n.slug)
  if (needsSlugs.length > 0) {
    await Promise.all(needsSlugs.map(n => n.save().catch(() => {})))
  }

  return paginatedResponse(res, nfts, pagination, 'NFTs retrieved successfully')
})

/**
 * @desc    Get single NFT by ID
 * @route   GET /api/nfts/:id
 * @access  Public
 */
const getNFTById = asyncHandler(async (req, res, next) => {
  const { id } = req.params
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(id)
  const query = isObjectId ? { _id: id } : { slug: id }

  const nft = await NFT.findOne(query)
    .populate('creator', 'displayName walletAddress avatar isVerified')
    .populate('owner', 'displayName walletAddress avatar')
    .populate('transactionHistory.from', 'displayName walletAddress')
    .populate('transactionHistory.to', 'displayName walletAddress')

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  if (!nft.isActive) {
    return next(new ApiError('NFT is not available', 404))
  }

  // Lazy slug generation
  if (!nft.slug) {
    await nft.save().catch(() => {})
  }

  return successResponse(res, nft)
})

/**
 * @desc    Get NFTs by creator
 * @route   GET /api/nfts/creator/:userId
 * @access  Public
 */
const getNFTsByCreator = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 12 } = req.query

  const filter = {
    creator: req.params.userId,
    isActive: true,
  }

  const total = await NFT.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const nfts = await NFT.find(filter)
    .populate('creator', 'displayName walletAddress avatar')
    .populate('owner', 'displayName walletAddress avatar')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  // Lazy slug generation
  const needsSlugs = nfts.filter(n => !n.slug)
  if (needsSlugs.length > 0) {
    await Promise.all(needsSlugs.map(n => n.save().catch(() => {})))
  }

  return paginatedResponse(res, nfts, pagination, 'NFTs retrieved successfully')
})

/**
 * @desc    Get NFTs owned by user
 * @route   GET /api/nfts/owned/:userId
 * @access  Public
 */
const getNFTsByOwner = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 12 } = req.query

  const filter = {
    owner: req.params.userId,
    isActive: true,
  }

  const total = await NFT.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const nfts = await NFT.find(filter)
    .populate('creator', 'displayName walletAddress avatar')
    .populate('owner', 'displayName walletAddress avatar')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.limit)

  // Lazy slug generation
  const needsSlugs = nfts.filter(n => !n.slug)
  if (needsSlugs.length > 0) {
    await Promise.all(needsSlugs.map(n => n.save().catch(() => {})))
  }

  return paginatedResponse(res, nfts, pagination, 'NFTs retrieved successfully')
})

/**
 * @desc    Get NFTs created by current authenticated user
 * @route   GET /api/nfts/created/me
 * @access  Private
 */
const getMyCreatedNFTs = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50 } = req.query

  const filter = {
    creator: req.user.id,
    isActive: true,
  }

  const total = await NFT.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const nfts = await NFT.find(filter)
    .populate('creator', 'displayName walletAddress avatar isVerified')
    .populate('owner', 'displayName walletAddress avatar')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.perPage)

  // Lazy slug generation
  const needsSlugs1 = nfts.filter(n => !n.slug)
  if (needsSlugs1.length > 0) {
    await Promise.all(needsSlugs1.map(n => n.save().catch(() => {})))
  }

  return successResponse(res, {
    nfts,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      pages: pagination.pages,
    },
  })
})

/**
 * @desc    Get NFTs owned by current authenticated user
 * @route   GET /api/nfts/owned/me
 * @access  Private
 */
const getMyOwnedNFTs = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 12 } = req.query

  // Only return NFTs the user owns but did NOT create (i.e., purchased NFTs)
  const filter = {
    owner: req.user.id,
    creator: { $ne: req.user.id },
    isActive: true,
  }

  const total = await NFT.countDocuments(filter)
  const pagination = getPagination(page, limit, total)

  const nfts = await NFT.find(filter)
    .populate('creator', 'displayName walletAddress avatar')
    .populate('owner', 'displayName walletAddress avatar')
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.limit)

  // Lazy slug generation
  const needsSlugs2 = nfts.filter(n => !n.slug)
  if (needsSlugs2.length > 0) {
    await Promise.all(needsSlugs2.map(n => n.save().catch(() => {})))
  }

  return successResponse(res, {
    nfts,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      pages: pagination.pages,
    },
  })
})

/**
 * @desc    Update NFT
 * @route   PUT /api/nfts/:id
 * @access  Private (Creator only)
 */
const updateNFT = asyncHandler(async (req, res, next) => {
  let nft = await NFT.findById(req.params.id)

  // Helper to clean up uploaded files on error
  const cleanupFiles = () => {
    if (req.file) deleteFile(req.file.path)
    if (req.files) {
      if (Array.isArray(req.files)) {
        req.files.forEach(f => deleteFile(f.path))
      } else {
        if (req.files.image) req.files.image.forEach(f => deleteFile(f.path))
        if (req.files.images) req.files.images.forEach(f => deleteFile(f.path))
        if (req.files.audio) req.files.audio.forEach(f => deleteFile(f.path))
      }
    }
  }

  if (!nft) {
    cleanupFiles()
    return next(new ApiError('NFT not found', 404))
  }

  // Only creator can update
  if (nft.creator.toString() !== req.user.id) {
    cleanupFiles()
    return next(new ApiError('Not authorized to update this NFT', 403))
  }

  // Cannot update if sold
  if (nft.isSold) {
    cleanupFiles()
    return next(new ApiError('Cannot update a sold NFT', 400))
  }

  const {
    title,
    description,
    category,
    price,
    listingType,
    tags,
    royaltyPercent,
    // Physical details
    width,
    height,
    depth,
    dimensionUnit,
    weightValue,
    weightUnit,
    medium,
    yearCreated,
    shipsFrom,
    shippingInfo,
    // Music details
    genre,
    hasRoyaltyShares,
    pricePerShare,
    sharesToSell,
  } = req.body

  // Update basic fields
  if (title !== undefined) nft.title = title.trim()
  if (description !== undefined) nft.description = description.trim()
  if (category !== undefined) nft.category = category
  if (price !== undefined) nft.price = parseFloat(price)
  if (listingType !== undefined) nft.listingType = listingType
  if (royaltyPercent !== undefined) nft.royaltyPercent = parseInt(royaltyPercent)

  // Update tags
  if (tags !== undefined) {
    nft.tags = Array.isArray(tags)
      ? tags.map(t => t.trim().toLowerCase())
      : tags.split(',').map(t => t.trim().toLowerCase())
  }

  // Update images if new ones uploaded
  // Support: req.files as array (from .array()), req.files.images (from .fields()), or req.file (legacy single)
  const newImageFiles = Array.isArray(req.files) ? req.files
    : req.files?.images ? req.files.images
    : req.file ? [req.file]
    : req.files?.image ? req.files.image
    : []

  // keepImagePaths: JSON array of existing image paths to keep (for physical NFT multi-image edit)
  let keepImagePaths = null
  if (req.body.keepImagePaths !== undefined) {
    try { keepImagePaths = JSON.parse(req.body.keepImagePaths) } catch (e) { keepImagePaths = [] }
  }

  if (newImageFiles.length > 0 || keepImagePaths !== null) {
    // Determine which existing images to delete
    const existingImages = nft.images && nft.images.length > 0
      ? nft.images
      : nft.image ? [nft.image] : []

    existingImages.forEach(img => {
      const shouldKeep = keepImagePaths && keepImagePaths.includes(img)
      if (!shouldKeep) {
        const oldPath = img.replace('/uploads/', 'uploads/')
        deleteFile(oldPath)
      }
    })

    const newPaths = newImageFiles.map(f => `/uploads/nfts/${f.filename}`)
    const keptPaths = keepImagePaths || []
    const allImagePaths = [...keptPaths, ...newPaths]

    if (allImagePaths.length > 0) {
      nft.image = allImagePaths[0]
      nft.images = allImagePaths
    }
  }

  // Update audio file if new one uploaded (music NFTs)
  if (req.files?.audio?.[0] && nft.isMusic) {
    if (nft.audioFile) {
      const oldAudioPath = nft.audioFile.replace('/uploads/', 'uploads/')
      deleteFile(oldAudioPath)
    }
    nft.audioFile = `/uploads/music/${req.files.audio[0].filename}`
  }

  // Update music details
  if (nft.isMusic) {
    if (genre !== undefined) {
      if (!nft.musicDetails) nft.musicDetails = {}
      nft.musicDetails.genre = genre.trim()
    }
    if (hasRoyaltyShares !== undefined) {
      const enableShares = hasRoyaltyShares === 'true' || hasRoyaltyShares === true
      nft.hasRoyaltyShares = enableShares
      if (enableShares) {
        if (!nft.royaltyShareConfig) {
          nft.royaltyShareConfig = {
            totalShares: ROYALTY_SHARES.TOTAL_SHARES,
            shareIncrement: ROYALTY_SHARES.SHARE_INCREMENT,
            sharesAvailable: ROYALTY_SHARES.TOTAL_SHARES,
            sharesSold: 0,
          }
        }
        if (pricePerShare !== undefined) nft.royaltyShareConfig.pricePerShare = parseFloat(pricePerShare)
        if (sharesToSell !== undefined) {
          const newShares = Math.min(Math.max(parseInt(sharesToSell), 1), ROYALTY_SHARES.TOTAL_SHARES)
          nft.royaltyShareConfig.sharesAvailable = newShares - (nft.royaltyShareConfig.sharesSold || 0)
        }
      }
    }
  }

  // Update physical details if type is physical
  if (nft.type === 'physical') {
    if (!nft.physicalDetails) {
      nft.physicalDetails = { dimensions: {}, weight: {} }
    }

    if (width !== undefined) nft.physicalDetails.dimensions.width = parseFloat(width)
    if (height !== undefined) nft.physicalDetails.dimensions.height = parseFloat(height)
    if (depth !== undefined) nft.physicalDetails.dimensions.depth = parseFloat(depth)
    if (dimensionUnit !== undefined) nft.physicalDetails.dimensions.unit = dimensionUnit
    if (weightValue !== undefined) nft.physicalDetails.weight.value = parseFloat(weightValue)
    if (weightUnit !== undefined) nft.physicalDetails.weight.unit = weightUnit
    if (medium !== undefined) nft.physicalDetails.medium = medium.trim()
    if (yearCreated !== undefined) nft.physicalDetails.yearCreated = parseInt(yearCreated)
    if (shipsFrom !== undefined) nft.physicalDetails.shipsFrom = shipsFrom.trim()
    if (shippingInfo !== undefined) nft.physicalDetails.shippingInfo = shippingInfo.trim()
  }

  await nft.save()

  // Populate for response
  await nft.populate('creator', 'displayName walletAddress avatar')
  await nft.populate('owner', 'displayName walletAddress avatar')

  return successResponse(res, nft, 'NFT updated successfully')
})

/**
 * @desc    Delete NFT (hard delete - removes from DB + deletes image file)
 * @route   DELETE /api/nfts/:id
 * @access  Private (Creator only, not sold)
 */
const deleteNFT = asyncHandler(async (req, res, next) => {
  const nft = await NFT.findById(req.params.id)

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  // Only creator can delete
  if (nft.creator.toString() !== req.user.id) {
    return next(new ApiError('Not authorized to delete this NFT', 403))
  }

  // Cannot delete if sold (minted on blockchain)
  if (nft.isSold) {
    return next(new ApiError('Cannot delete a sold artwork', 400))
  }

  // Delete all image files from uploads folder
  if (nft.images && nft.images.length > 0) {
    nft.images.forEach(img => {
      const imagePath = img.replace('/uploads/', 'uploads/')
      deleteFile(imagePath)
    })
  } else if (nft.image) {
    const imagePath = nft.image.replace('/uploads/', 'uploads/')
    deleteFile(imagePath)
  }

  // Hard delete from database
  await nft.deleteOne()

  // Update user stats
  await User.findByIdAndUpdate(req.user.id, {
    $inc: { 'stats.nftsCreated': -1 },
  })

  return successResponse(res, null, 'Artwork deleted successfully')
})

/**
 * @desc    Toggle NFT listing status
 * @route   PATCH /api/nfts/:id/listing
 * @access  Private (Owner only)
 */
const toggleListing = asyncHandler(async (req, res, next) => {
  const nft = await NFT.findById(req.params.id)

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  // Only owner can toggle listing
  if (nft.owner.toString() !== req.user.id) {
    return next(new ApiError('Not authorized to change listing status', 403))
  }

  if (!nft.isActive) {
    return next(new ApiError('NFT is not active', 400))
  }

  if (nft.isSold) {
    return next(new ApiError('Cannot change listing status of a sold NFT', 400))
  }

  nft.isListed = !nft.isListed
  await nft.save()

  return successResponse(res, {
    isListed: nft.isListed,
  }, `NFT ${nft.isListed ? 'listed' : 'unlisted'} successfully`)
})

/**
 * @desc    Increment NFT view count
 * @route   PATCH /api/nfts/:id/view
 * @access  Public
 */
const incrementViews = asyncHandler(async (req, res, next) => {
  const { id } = req.params
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(id)
  const query = isObjectId ? { _id: id } : { slug: id }

  const nft = await NFT.findOneAndUpdate(
    query,
    { $inc: { 'stats.views': 1 } },
    { new: true }
  )

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  return successResponse(res, {
    views: nft.stats.views,
  })
})

/**
 * @desc    Toggle like on an NFT (like/unlike)
 * @route   PATCH /api/nfts/:id/like
 * @access  Private
 */
const toggleLike = asyncHandler(async (req, res, next) => {
  const { id } = req.params
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(id)
  const query = isObjectId ? { _id: id } : { slug: id }
  const nft = await NFT.findOne(query)

  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  const userId = req.user.id.toString()
  const likedBy = nft.likedBy || []
  // Use .some() with .toString() because likedBy contains ObjectIds, not strings
  const alreadyLiked = likedBy.some((id) => id.toString() === userId)

  if (alreadyLiked) {
    // Unlike
    nft.likedBy = likedBy.filter((id) => id.toString() !== userId)
    nft.stats.likes = Math.max(0, (nft.stats.likes || 0) - 1)
  } else {
    // Like
    nft.likedBy.push(userId)
    nft.stats.likes = (nft.stats.likes || 0) + 1
  }

  await nft.save()

  return successResponse(res, {
    liked: !alreadyLiked,
    likes: nft.stats.likes,
  })
})

/**
 * @desc    Get NFT categories
 * @route   GET /api/nfts/categories
 * @access  Public
 */
const getCategories = asyncHandler(async (req, res) => {
  return successResponse(res, NFT_CATEGORIES)
})

module.exports = {
  createNFT,
  createMusicNFT,
  confirmMint,
  getMintTransaction,
  requestAirdrop,
  getWalletBalance,
  getAllNFTs,
  getNFTById,
  getNFTsByCreator,
  getNFTsByOwner,
  getMyCreatedNFTs,
  getMyOwnedNFTs,
  updateNFT,
  deleteNFT,
  toggleListing,
  incrementViews,
  toggleLike,
  getCategories,
}
