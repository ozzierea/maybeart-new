const express = require('express')
const router = express.Router()

const {
  getAllUsers,
  getUserById,
  toggleBanUser,
  toggleVerifyUser,
  changeUserRole,
  deleteUser,
  getUserNFTs,
  getUserOrders,
} = require('../controllers/adminUserController')

const { adminProtect, requireRole } = require('../middleware/adminAuth')
const { ADMIN_ROLES } = require('../models/Admin')

const {
  idParamValidator,
  usersQueryValidator,
  banValidator,
  changeRoleValidator,
} = require('../validators/adminUserValidator')

// All routes require admin auth
router.use(adminProtect)

// List & search users
router.get('/', usersQueryValidator, getAllUsers)

// User details & related data (specific routes before /:id)
router.get('/:id/nfts', idParamValidator, getUserNFTs)
router.get('/:id/orders', idParamValidator, getUserOrders)
router.get('/:id', idParamValidator, getUserById)

// User actions
router.patch('/:id/ban', banValidator, toggleBanUser)
router.patch('/:id/verify', idParamValidator, toggleVerifyUser)
router.patch('/:id/role', changeRoleValidator, changeUserRole)

// Delete user (admin or super_admin only)
router.delete('/:id', requireRole(ADMIN_ROLES.ADMIN, ADMIN_ROLES.SUPER_ADMIN), idParamValidator, deleteUser)

module.exports = router
