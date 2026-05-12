const express = require('express')
const router = express.Router()

const {
  // Orders
  createOrder,
  getMyPurchases,
  getMySales,
  getOrderById,
  getOrderByNumber,
  updateShipping,
  confirmDelivery,
  cancelOrder,
  // Claims
  claimOrderNFT,
  // Disputes
  openDispute,
  getDispute,
  addDisputeEvidence,
  resolveDispute,
  // Admin
  autoCancelStaleOrders,
} = require('../controllers/orderController')

const { protect, authorize } = require('../../middleware/auth')
const { uploadDispute } = require('../../middleware/upload')

const {
  idParamValidator,
  orderNumberParamValidator,
  createOrderValidator,
  updateShippingValidator,
  cancelOrderValidator,
  openDisputeValidator,
  addEvidenceValidator,
  ordersQueryValidator,
  claimNFTValidator,
} = require('../validators/orderValidator')

// All order routes are protected
router.use(protect)

// ============================
// ORDER ROUTES
// ============================
router.post('/', createOrderValidator, createOrder)
router.get('/my-purchases', ordersQueryValidator, getMyPurchases)
router.get('/my-sales', ordersQueryValidator, getMySales)
router.get('/number/:orderNumber', orderNumberParamValidator, getOrderByNumber)
router.get('/:id', idParamValidator, getOrderById)
router.patch('/:id/shipping', updateShippingValidator, updateShipping)
router.patch('/:id/delivered', idParamValidator, confirmDelivery)
router.patch('/:id/cancel', cancelOrderValidator, cancelOrder)

// ============================
// CLAIM ROUTES (mint NFT after delivery)
// ============================
router.post('/:id/claim', claimNFTValidator, claimOrderNFT)

// ============================
// DISPUTE ROUTES
// ============================
router.post('/:id/dispute', uploadDispute, openDisputeValidator, openDispute)
router.get('/:id/dispute', idParamValidator, getDispute)
router.post('/:id/dispute/evidence', addEvidenceValidator, addDisputeEvidence)

// ============================
// ADMIN ROUTES
// ============================
router.patch('/:id/dispute/resolve', authorize('admin'), resolveDispute)
router.post('/auto-cancel-stale', authorize('admin'), autoCancelStaleOrders)

module.exports = router
