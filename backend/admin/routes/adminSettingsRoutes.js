const express = require('express')
const router = express.Router()

const {
  getSettings,
  updateFees,
  updateTokenSettings,
  updateStakingSettings,
  updatePlatformInfo,
  updateWallets,
  addAnnouncement,
  deleteAnnouncement,
  toggleAnnouncement,
  getActiveAnnouncements,
} = require('../controllers/adminSettingsController')

const { adminProtect, requireRole } = require('../middleware/adminAuth')
const { ADMIN_ROLES } = require('../models/Admin')

const {
  announcementIdValidator,
  feesValidator,
  tokenSettingsValidator,
  stakingSettingsValidator,
  platformInfoValidator,
  walletsValidator,
  announcementValidator,
} = require('../validators/adminSettingsValidator')

// Public endpoint for active announcements
router.get('/announcements/active', getActiveAnnouncements)

// All other routes require admin auth
router.use(adminProtect)

// Get all settings
router.get('/', getSettings)

// Update settings (super admin only)
router.put('/fees', requireRole(ADMIN_ROLES.SUPER_ADMIN), feesValidator, updateFees)
router.put('/token', requireRole(ADMIN_ROLES.SUPER_ADMIN), tokenSettingsValidator, updateTokenSettings)
router.put('/staking', requireRole(ADMIN_ROLES.SUPER_ADMIN), stakingSettingsValidator, updateStakingSettings)
router.put('/platform', requireRole(ADMIN_ROLES.SUPER_ADMIN), platformInfoValidator, updatePlatformInfo)
router.put('/wallets', requireRole(ADMIN_ROLES.SUPER_ADMIN), walletsValidator, updateWallets)

// Announcements (any admin)
router.post('/announcements', announcementValidator, addAnnouncement)
router.delete('/announcements/:announcementId', announcementIdValidator, deleteAnnouncement)
router.patch('/announcements/:announcementId/toggle', announcementIdValidator, toggleAnnouncement)

module.exports = router
