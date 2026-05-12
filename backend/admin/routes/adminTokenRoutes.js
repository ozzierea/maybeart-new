const express = require('express')
const router = express.Router()

const {
  // Token Purchases
  getAllPurchases,
  getPurchaseById,
  updatePurchaseStatus,
  getTokenStats,
  // Staking
  getAllStakers,
  getStakingStats,
  getStakingHistory,
} = require('../controllers/adminTokenController')

const { adminProtect } = require('../middleware/adminAuth')

const {
  idParamValidator,
  purchasesQueryValidator,
  updatePurchaseStatusValidator,
  stakingQueryValidator,
} = require('../validators/adminTokenValidator')

// All routes require admin auth
router.use(adminProtect)

// ============================
// TOKEN STATS
// ============================
router.get('/stats', getTokenStats)

// ============================
// TOKEN PURCHASES
// ============================
router.get('/purchases', purchasesQueryValidator, getAllPurchases)
router.get('/purchases/:id', idParamValidator, getPurchaseById)
router.patch('/purchases/:id/status', updatePurchaseStatusValidator, updatePurchaseStatus)

// ============================
// STAKING
// ============================
router.get('/staking', stakingQueryValidator, getAllStakers)
router.get('/staking/stats', getStakingStats)
router.get('/staking/history', stakingQueryValidator, getStakingHistory)

module.exports = router
