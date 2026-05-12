const express = require('express')
const router = express.Router()

const {
  // Rounds
  getAllRounds,
  createRound,
  updateRound,
  deleteRound,
  closeRound,
  // Applications
  getAllApplications,
  getApplicationById,
  updateApplicationStatus,
  createApplication,
} = require('../controllers/adminGrantController')

const { adminProtect, requireRole } = require('../middleware/adminAuth')
const { ADMIN_ROLES } = require('../models/Admin')

const {
  idParamValidator,
  createRoundValidator,
  updateRoundValidator,
  roundsQueryValidator,
  applicationsQueryValidator,
  updateAppStatusValidator,
} = require('../validators/adminGrantValidator')

// All routes require admin auth
router.use(adminProtect)

// ============================
// APPLICATION ROUTES (before rounds/:id catch-all)
// ============================
router.get('/applications', applicationsQueryValidator, getAllApplications)
router.post('/applications', createApplication)
router.get('/applications/:id', idParamValidator, getApplicationById)
router.patch('/applications/:id/status', updateAppStatusValidator, updateApplicationStatus)

// ============================
// ROUND ROUTES
// ============================
router.get('/rounds', roundsQueryValidator, getAllRounds)
router.post('/rounds', createRoundValidator, createRound)
router.put('/rounds/:id', updateRoundValidator, updateRound)
router.patch('/rounds/:id/close', idParamValidator, closeRound)
router.delete('/rounds/:id', requireRole(ADMIN_ROLES.ADMIN, ADMIN_ROLES.SUPER_ADMIN), idParamValidator, deleteRound)

module.exports = router
