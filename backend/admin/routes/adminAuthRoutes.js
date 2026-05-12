const express = require('express')
const router = express.Router()

const {
  adminLogin,
  getAdminMe,
  adminLogout,
  updateAdminProfile,
  changePassword,
  createAdmin,
  listAdmins,
  deactivateAdmin,
  setupSuperAdmin,
} = require('../controllers/adminAuthController')

const { adminProtect, requireRole } = require('../middleware/adminAuth')
const { ADMIN_ROLES } = require('../models/Admin')

const {
  idParamValidator,
  loginValidator,
  setupValidator,
  createAdminValidator,
  updateProfileValidator,
  changePasswordValidator,
} = require('../validators/adminAuthValidator')

// ============================
// PUBLIC ROUTES
// ============================
router.post('/login', loginValidator, adminLogin)
router.post('/setup', setupValidator, setupSuperAdmin)

// ============================
// PROTECTED ROUTES (any admin)
// ============================
router.get('/me', adminProtect, getAdminMe)
router.post('/logout', adminProtect, adminLogout)
router.put('/profile', adminProtect, updateProfileValidator, updateAdminProfile)
router.put('/password', adminProtect, changePasswordValidator, changePassword)

// ============================
// SUPER ADMIN ROUTES
// ============================
router.post('/create', adminProtect, requireRole(ADMIN_ROLES.SUPER_ADMIN), createAdminValidator, createAdmin)
router.get('/admins', adminProtect, requireRole(ADMIN_ROLES.SUPER_ADMIN), listAdmins)
router.patch('/admins/:id/deactivate', adminProtect, requireRole(ADMIN_ROLES.SUPER_ADMIN), idParamValidator, deactivateAdmin)

module.exports = router
