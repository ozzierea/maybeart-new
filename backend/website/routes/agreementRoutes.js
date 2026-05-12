const express = require('express')
const router = express.Router()

const {
  signSellerAgreement,
  signBuyerAgreement,
  signBidderAgreement,
  signTokenPurchaseAgreement,
  getAgreementsByNFT,
  getMyAgreements,
  checkAgreement,
} = require('../controllers/agreementController')

const { protect } = require('../../middleware/auth')

const {
  signSellerValidator,
  signBuyerValidator,
  signBidderValidator,
  signTokenPurchaseValidator,
  nftIdParamValidator,
} = require('../validators/agreementValidator')

// All routes are protected
router.use(protect)

// Sign agreements
router.post('/seller', signSellerValidator, signSellerAgreement)
router.post('/buyer', signBuyerValidator, signBuyerAgreement)
router.post('/bidder', signBidderValidator, signBidderAgreement)
router.post('/token-purchase', signTokenPurchaseValidator, signTokenPurchaseAgreement)

// Get agreements
router.get('/me', getMyAgreements)
router.get('/nft/:nftId', nftIdParamValidator, getAgreementsByNFT)
router.get('/check/:nftId', nftIdParamValidator, checkAgreement)

module.exports = router
