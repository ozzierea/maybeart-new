const Agreement = require('../models/Agreement')
const { AGREEMENT_TYPE, COPYRIGHT_TRANSFER } = require('../models/Agreement')
const NFT = require('../models/NFT')
const User = require('../models/User')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse } = require('../../utils/helpers')

/**
 * Generate the full agreement text based on type and copyright selection
 */
const generateAgreementText = (type, copyrightTransfer, nftTitle, sellerName, buyerName) => {
  const copyrightSection = copyrightTransfer === COPYRIGHT_TRANSFER.FULL_COPYRIGHT
    ? `COPYRIGHT TRANSFER: Full copyright ownership of the artwork "${nftTitle}" transfers to the buyer upon completion of the transaction. The seller relinquishes all copyright claims to the work.`
    : `LICENSE GRANT: The buyer receives a license to display and use the NFT artwork "${nftTitle}". The original artist/seller retains full copyright ownership of the underlying work.`

  return `MAYBEART LLC - NFT Copyright Toggle & User Agreement (v1.0)

This Agreement governs NFT transactions conducted on the MAYBEART platform. By listing, purchasing, or interacting with NFTs on the platform, users agree to the terms contained herein.

Plain Language Summary (For Users)
- NFT purchases are final and recorded permanently on the blockchain.
- Gas fees are non-refundable.
- Some NFTs transfer only a license; others transfer full copyright ownership.
- ${copyrightTransfer === COPYRIGHT_TRANSFER.FULL_COPYRIGHT ? 'Full copyright transfer is selected — ownership of the copyright moves to the buyer.' : 'License-only is selected — the artist retains copyright.'}
- Disputes are resolved through binding arbitration, not court.
- MAYBEART limits its financial liability as described below.

${copyrightSection}

Binding Arbitration & Class Action Waiver
Any dispute arising from use of the MAYBEART platform or NFT transactions shall be resolved exclusively through binding arbitration administered by the American Arbitration Association (AAA) in Hays County, Texas. Users waive the right to trial by jury and agree not to participate in class actions. All claims must be brought individually.

Limitation of Liability
To the maximum extent permitted by law, MAYBEART LLC shall not be liable for indirect, incidental, consequential, or punitive damages arising from NFT transactions, blockchain activity, smart contract execution, or third-party services. Total liability shall not exceed the greater of: (A) The fees paid to MAYBEART in the disputed transaction; or (B) $1,000 USD.

${type === AGREEMENT_TYPE.SELLER_LISTING ? `Seller Name: ${sellerName}` : `Buyer Name: ${buyerName}`}
Agreement Type: ${type === AGREEMENT_TYPE.SELLER_LISTING ? 'Seller Listing Agreement' : 'Buyer Purchase Agreement'}
NFT: ${nftTitle}
Date: ${new Date().toISOString()}

End of Document`
}

/**
 * @desc    Sign seller listing agreement (when creating/listing an NFT)
 * @route   POST /api/agreements/seller
 * @access  Private
 */
const signSellerAgreement = asyncHandler(async (req, res, next) => {
  const { nftId, copyrightTransfer, signerName, signatureWallet } = req.body

  // Validate copyright transfer type
  if (!Object.values(COPYRIGHT_TRANSFER).includes(copyrightTransfer)) {
    return next(new ApiError('Invalid copyright transfer type', 400))
  }

  // Get NFT
  const nft = await NFT.findById(nftId)
  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  // Verify the signer is the NFT creator
  if (nft.creator.toString() !== req.user.id) {
    return next(new ApiError('Only the NFT creator can sign the seller agreement', 403))
  }

  // Check if seller already signed for this NFT
  const existingAgreement = await Agreement.findOne({
    nft: nftId,
    signer: req.user.id,
    agreementType: AGREEMENT_TYPE.SELLER_LISTING,
  })

  if (existingAgreement) {
    return next(new ApiError('Seller agreement already signed for this NFT', 400))
  }

  // Get signer info
  const user = await User.findById(req.user.id)

  // Generate agreement text
  const agreementText = generateAgreementText(
    AGREEMENT_TYPE.SELLER_LISTING,
    copyrightTransfer,
    nft.title,
    signerName || user.displayName || 'Seller',
    ''
  )

  // Create agreement
  const agreement = await Agreement.create({
    nft: nftId,
    signer: req.user.id,
    agreementType: AGREEMENT_TYPE.SELLER_LISTING,
    copyrightTransfer,
    signatureWallet: signatureWallet || user.walletAddress,
    signerName: signerName || user.displayName || 'Unknown',
    agreementText,
    ipAddress: req.ip || req.connection?.remoteAddress || '',
  })

  // Update NFT with copyright transfer type and agreement status
  nft.copyrightTransfer = copyrightTransfer
  nft.sellerAgreementSigned = true
  await nft.save()

  return successResponse(res, agreement, 'Seller agreement signed successfully', 201)
})

/**
 * @desc    Sign buyer purchase agreement (when buying an NFT)
 * @route   POST /api/agreements/buyer
 * @access  Private
 */
const signBuyerAgreement = asyncHandler(async (req, res, next) => {
  const { nftId, signerName, signatureWallet } = req.body

  // Get NFT
  const nft = await NFT.findById(nftId)
  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  // Make sure buyer is not the seller
  if (nft.creator.toString() === req.user.id) {
    return next(new ApiError('Cannot sign buyer agreement for your own NFT', 400))
  }

  // Check if buyer already signed for this NFT
  const existingAgreement = await Agreement.findOne({
    nft: nftId,
    signer: req.user.id,
    agreementType: AGREEMENT_TYPE.BUYER_PURCHASE,
  })

  if (existingAgreement) {
    // Already signed, return it
    return successResponse(res, existingAgreement, 'Buyer agreement already signed')
  }

  // Get signer info
  const user = await User.findById(req.user.id)

  // Generate agreement text using the copyright type the seller chose
  const agreementText = generateAgreementText(
    AGREEMENT_TYPE.BUYER_PURCHASE,
    nft.copyrightTransfer || COPYRIGHT_TRANSFER.LICENSE_ONLY,
    nft.title,
    '',
    signerName || user.displayName || 'Buyer'
  )

  // Create agreement
  const agreement = await Agreement.create({
    nft: nftId,
    signer: req.user.id,
    agreementType: AGREEMENT_TYPE.BUYER_PURCHASE,
    copyrightTransfer: nft.copyrightTransfer || COPYRIGHT_TRANSFER.LICENSE_ONLY,
    signatureWallet: signatureWallet || user.walletAddress,
    signerName: signerName || user.displayName || 'Unknown',
    agreementText,
    ipAddress: req.ip || req.connection?.remoteAddress || '',
  })

  // Update NFT
  nft.buyerAgreementSigned = true
  await nft.save()

  return successResponse(res, agreement, 'Buyer agreement signed successfully', 201)
})

/**
 * @desc    Sign bidder auction agreement (when placing a bid)
 * @route   POST /api/agreements/bidder
 * @access  Private
 */
const signBidderAgreement = asyncHandler(async (req, res, next) => {
  const { nftId, signerName, signatureWallet } = req.body

  // Get NFT
  const nft = await NFT.findById(nftId)
  if (!nft) {
    return next(new ApiError('NFT not found', 404))
  }

  // Make sure bidder is not the seller
  if (nft.creator.toString() === req.user.id) {
    return next(new ApiError('Cannot sign bidder agreement for your own NFT', 400))
  }

  // Check if bidder already signed for this NFT
  const existingAgreement = await Agreement.findOne({
    nft: nftId,
    signer: req.user.id,
    agreementType: AGREEMENT_TYPE.BIDDER_AUCTION,
  })

  if (existingAgreement) {
    return successResponse(res, existingAgreement, 'Bidder agreement already signed')
  }

  // Get signer info
  const user = await User.findById(req.user.id)

  const copyrightType = nft.copyrightTransfer || COPYRIGHT_TRANSFER.LICENSE_ONLY

  // Generate agreement text
  const agreementText = `MAYBEART LLC - NFT Auction Bidder Agreement (v1.0)

This Agreement governs auction bid transactions conducted on the MAYBEART platform. By placing a bid, you agree to the terms contained herein.

Plain Language Summary
- Your bid is legally binding. If you win the auction, you are obligated to complete the purchase.
- If you are outbid, your funds will be returned automatically.
- Gas fees are non-refundable.
- ${copyrightType === COPYRIGHT_TRANSFER.FULL_COPYRIGHT ? 'Full copyright transfer is selected — ownership of the copyright moves to the winning bidder.' : 'License-only is selected — the artist retains copyright. The winner receives a license to display and use the NFT.'}
- Disputes are resolved through binding arbitration, not court.
- MAYBEART limits its financial liability as described below.

${copyrightType === COPYRIGHT_TRANSFER.FULL_COPYRIGHT
    ? `COPYRIGHT TRANSFER: Full copyright ownership of the artwork "${nft.title}" transfers to the winning bidder upon completion of the auction.`
    : `LICENSE GRANT: The winning bidder receives a license to display and use the NFT artwork "${nft.title}". The original artist retains full copyright ownership.`
  }

Binding Arbitration & Class Action Waiver
Any dispute arising from use of the MAYBEART platform or NFT auction transactions shall be resolved exclusively through binding arbitration administered by the American Arbitration Association (AAA) in Hays County, Texas. Users waive the right to trial by jury and agree not to participate in class actions. All claims must be brought individually.

Limitation of Liability
To the maximum extent permitted by law, MAYBEART LLC shall not be liable for indirect, incidental, consequential, or punitive damages arising from NFT transactions, blockchain activity, smart contract execution, or third-party services. Total liability shall not exceed the greater of: (A) The fees paid to MAYBEART in the disputed transaction; or (B) $1,000 USD.

Bidder Name: ${signerName || user.displayName || 'Bidder'}
Agreement Type: Bidder Auction Agreement
NFT: ${nft.title}
Date: ${new Date().toISOString()}

End of Document`

  // Create agreement
  const agreement = await Agreement.create({
    nft: nftId,
    signer: req.user.id,
    agreementType: AGREEMENT_TYPE.BIDDER_AUCTION,
    copyrightTransfer: copyrightType,
    signatureWallet: signatureWallet || user.walletAddress,
    signerName: signerName || user.displayName || 'Unknown',
    agreementText,
    ipAddress: req.ip || req.connection?.remoteAddress || '',
  })

  return successResponse(res, agreement, 'Bidder agreement signed successfully', 201)
})

/**
 * @desc    Sign token purchase agreement
 * @route   POST /api/agreements/token-purchase
 * @access  Private
 */
const signTokenPurchaseAgreement = asyncHandler(async (req, res, next) => {
  const { tokenAmount, signerName, signatureWallet } = req.body

  // Get signer info
  const user = await User.findById(req.user.id)
  if (!user) {
    return next(new ApiError('User not found', 404))
  }

  // Generate agreement text
  const agreementText = `MAYBEART LLC - Token Purchase Agreement (v1.0)

This Agreement governs $MAYBEART token purchases conducted on the MAYBEART platform. By purchasing tokens, you agree to the terms contained herein.

Plain Language Summary
- $MAYBEART is a utility token for the MaybeArt platform.
- Token purchases are final and recorded on the Solana blockchain.
- Tokens can be used for governance voting, staking, and platform participation.
- Gas fees are non-refundable.
- Token value may fluctuate; MAYBEART makes no guarantees regarding token value.
- Disputes are resolved through binding arbitration, not court.
- MAYBEART limits its financial liability as described below.

Token Purchase Details
- Amount: ${tokenAmount || 'As specified'} $MAYBEART tokens
- Payment Method: SOL (Solana)

Binding Arbitration & Class Action Waiver
Any dispute arising from use of the MAYBEART platform or token transactions shall be resolved exclusively through binding arbitration administered by the American Arbitration Association (AAA) in Hays County, Texas. Users waive the right to trial by jury and agree not to participate in class actions. All claims must be brought individually.

Limitation of Liability
To the maximum extent permitted by law, MAYBEART LLC shall not be liable for indirect, incidental, consequential, or punitive damages arising from token transactions, blockchain activity, or third-party services. Total liability shall not exceed the greater of: (A) The fees paid to MAYBEART in the disputed transaction; or (B) $1,000 USD.

Purchaser Name: ${signerName || user.displayName || 'Purchaser'}
Agreement Type: Token Purchase Agreement
Date: ${new Date().toISOString()}

End of Document`

  // Create agreement (no NFT reference for token purchase)
  const agreement = await Agreement.create({
    nft: null,
    signer: req.user.id,
    agreementType: AGREEMENT_TYPE.TOKEN_PURCHASE,
    copyrightTransfer: 'not_applicable',
    signatureWallet: signatureWallet || user.walletAddress,
    signerName: signerName || user.displayName || 'Unknown',
    agreementText,
    ipAddress: req.ip || req.connection?.remoteAddress || '',
  })

  return successResponse(res, agreement, 'Token purchase agreement signed successfully', 201)
})

/**
 * @desc    Get agreements for an NFT
 * @route   GET /api/agreements/nft/:nftId
 * @access  Private
 */
const getAgreementsByNFT = asyncHandler(async (req, res, next) => {
  const agreements = await Agreement.find({ nft: req.params.nftId })
    .populate('signer', 'displayName walletAddress')
    .sort({ createdAt: -1 })

  return successResponse(res, agreements)
})

/**
 * @desc    Get my agreements
 * @route   GET /api/agreements/me
 * @access  Private
 */
const getMyAgreements = asyncHandler(async (req, res, next) => {
  const agreements = await Agreement.find({ signer: req.user.id })
    .populate('nft', 'title image price')
    .sort({ createdAt: -1 })

  return successResponse(res, agreements)
})

/**
 * @desc    Check if user has signed agreement for an NFT
 * @route   GET /api/agreements/check/:nftId
 * @access  Private
 */
const checkAgreement = asyncHandler(async (req, res, next) => {
  const { nftId } = req.params
  const { type } = req.query // 'seller_listing' or 'buyer_purchase'

  const agreement = await Agreement.findOne({
    nft: nftId,
    signer: req.user.id,
    agreementType: type || AGREEMENT_TYPE.BUYER_PURCHASE,
  })

  return successResponse(res, {
    signed: !!agreement,
    agreement: agreement || null,
  })
})

module.exports = {
  signSellerAgreement,
  signBuyerAgreement,
  signBidderAgreement,
  signTokenPurchaseAgreement,
  getAgreementsByNFT,
  getMyAgreements,
  checkAgreement,
}
