const express = require('express')
const router = express.Router()

const {
  getAllNFTs,
  getNFTById,
  toggleNFTActive,
  toggleNFTFeatured,
  deleteNFT,
  getCategoryStats,
  updateAdminNote,
} = require('../controllers/adminNFTController')

const { adminProtect, requireRole } = require('../middleware/adminAuth')
const { ADMIN_ROLES } = require('../models/Admin')

const {
  idParamValidator,
  nftsQueryValidator,
  toggleActiveValidator,
} = require('../validators/adminNFTValidator')

// All routes require admin auth
router.use(adminProtect)

// Stats (before /:id catch-all)
router.get('/stats/categories', getCategoryStats)

// List & details
router.get('/', nftsQueryValidator, getAllNFTs)
router.get('/:id', idParamValidator, getNFTById)

// Actions
router.patch('/:id/active', toggleActiveValidator, toggleNFTActive)
router.patch('/:id/feature', idParamValidator, toggleNFTFeatured)
router.put('/:id/note', idParamValidator, updateAdminNote)

// Delete (admin or super_admin only)
router.delete('/:id', requireRole(ADMIN_ROLES.ADMIN, ADMIN_ROLES.SUPER_ADMIN), idParamValidator, deleteNFT)

module.exports = router
