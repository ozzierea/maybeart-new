const express = require('express')
const router = express.Router()

const {
  // Orders
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  // Disputes
  getAllDisputes,
  resolveDispute,
  // Listings
  getAllListings,
  cancelListing,
} = require('../controllers/adminOrderController')

const { adminProtect } = require('../middleware/adminAuth')

const {
  idParamValidator,
  ordersQueryValidator,
  updateStatusValidator,
  disputesQueryValidator,
  resolveDisputeValidator,
  listingsQueryValidator,
} = require('../validators/adminOrderValidator')

// All routes require admin auth
router.use(adminProtect)

// ============================
// DISPUTE ROUTES (before /:id)
// ============================
router.get('/disputes/all', disputesQueryValidator, getAllDisputes)
router.patch('/disputes/:id/resolve', resolveDisputeValidator, resolveDispute)

// ============================
// LISTING ROUTES
// ============================
router.get('/listings', listingsQueryValidator, getAllListings)
router.patch('/listings/:id/cancel', idParamValidator, cancelListing)

// ============================
// ORDER ROUTES
// ============================
router.get('/', ordersQueryValidator, getAllOrders)
router.get('/:id', idParamValidator, getOrderById)
router.patch('/:id/status', updateStatusValidator, updateOrderStatus)

module.exports = router
