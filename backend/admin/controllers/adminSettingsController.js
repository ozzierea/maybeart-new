const PlatformSettings = require('../models/PlatformSettings')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse } = require('../../utils/helpers')

/**
 * @desc    Get platform settings
 * @route   GET /api/admin/settings
 * @access  Private (Admin)
 */
const getSettings = asyncHandler(async (req, res, next) => {
  const settings = await PlatformSettings.getSettings()

  return successResponse(res, settings, 'Settings retrieved')
})

/**
 * @desc    Update fee settings
 * @route   PUT /api/admin/settings/fees
 * @access  Private (Super Admin)
 */
const updateFees = asyncHandler(async (req, res, next) => {
  const { sellerPercent, grantsPercent, operationsPercent, treasuryPercent } = req.body

  // Validate total equals 100
  const total = sellerPercent + grantsPercent + operationsPercent + treasuryPercent

  if (total !== 100) {
    return next(new ApiError(`Fee percentages must add up to 100% (currently ${total}%)`, 400))
  }

  const settings = await PlatformSettings.getSettings()

  settings.fees.sellerPercent = sellerPercent
  settings.fees.grantsPercent = grantsPercent
  settings.fees.operationsPercent = operationsPercent
  settings.fees.treasuryPercent = treasuryPercent
  settings.updatedBy = req.admin.id

  await settings.save()

  return successResponse(res, settings.fees, 'Fee settings updated')
})

/**
 * @desc    Update token settings
 * @route   PUT /api/admin/settings/token
 * @access  Private (Super Admin)
 */
const updateTokenSettings = asyncHandler(async (req, res, next) => {
  const { pricePerToken, minPurchase, maxPurchase } = req.body

  const settings = await PlatformSettings.getSettings()

  if (pricePerToken !== undefined) settings.token.pricePerToken = pricePerToken
  if (minPurchase !== undefined) settings.token.minPurchase = minPurchase
  if (maxPurchase !== undefined) settings.token.maxPurchase = maxPurchase
  settings.updatedBy = req.admin.id

  await settings.save()

  return successResponse(res, settings.token, 'Token settings updated')
})

/**
 * @desc    Update staking settings
 * @route   PUT /api/admin/settings/staking
 * @access  Private (Super Admin)
 */
const updateStakingSettings = asyncHandler(async (req, res, next) => {
  const { minStake, votesThreshold } = req.body

  const settings = await PlatformSettings.getSettings()

  if (minStake !== undefined) settings.staking.minStake = minStake
  if (votesThreshold !== undefined) settings.staking.votesThreshold = votesThreshold
  settings.updatedBy = req.admin.id

  await settings.save()

  return successResponse(res, settings.staking, 'Staking settings updated')
})

/**
 * @desc    Update platform info
 * @route   PUT /api/admin/settings/platform
 * @access  Private (Super Admin)
 */
const updatePlatformInfo = asyncHandler(async (req, res, next) => {
  const { name, description, maintenanceMode, maintenanceMessage } = req.body

  const settings = await PlatformSettings.getSettings()

  if (name !== undefined) settings.platform.name = name.trim()
  if (description !== undefined) settings.platform.description = description.trim()
  if (maintenanceMode !== undefined) settings.platform.maintenanceMode = maintenanceMode
  if (maintenanceMessage !== undefined) settings.platform.maintenanceMessage = maintenanceMessage.trim()
  settings.updatedBy = req.admin.id

  await settings.save()

  return successResponse(res, settings.platform, 'Platform info updated')
})

/**
 * @desc    Update wallet addresses
 * @route   PUT /api/admin/settings/wallets
 * @access  Private (Super Admin)
 */
const updateWallets = asyncHandler(async (req, res, next) => {
  const { grants, operations, treasury } = req.body

  const settings = await PlatformSettings.getSettings()

  if (grants !== undefined) settings.wallets.grants = grants.trim()
  if (operations !== undefined) settings.wallets.operations = operations.trim()
  if (treasury !== undefined) settings.wallets.treasury = treasury.trim()
  settings.updatedBy = req.admin.id

  await settings.save()

  return successResponse(res, settings.wallets, 'Wallet addresses updated')
})

// ============================
// ANNOUNCEMENTS
// ============================

/**
 * @desc    Add announcement
 * @route   POST /api/admin/settings/announcements
 * @access  Private (Admin)
 */
const addAnnouncement = asyncHandler(async (req, res, next) => {
  const { title, message, type, expiresAt } = req.body

  const settings = await PlatformSettings.getSettings()

  settings.announcements.push({
    title: title.trim(),
    message: message.trim(),
    type: type || 'info',
    isActive: true,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
  })

  settings.updatedBy = req.admin.id
  await settings.save()

  const newAnnouncement = settings.announcements[settings.announcements.length - 1]

  return successResponse(res, newAnnouncement, 'Announcement added', 201)
})

/**
 * @desc    Delete announcement
 * @route   DELETE /api/admin/settings/announcements/:announcementId
 * @access  Private (Admin)
 */
const deleteAnnouncement = asyncHandler(async (req, res, next) => {
  const settings = await PlatformSettings.getSettings()

  const announcement = settings.announcements.id(req.params.announcementId)

  if (!announcement) {
    return next(new ApiError('Announcement not found', 404))
  }

  announcement.deleteOne()
  settings.updatedBy = req.admin.id
  await settings.save()

  return successResponse(res, null, 'Announcement deleted')
})

/**
 * @desc    Toggle announcement active status
 * @route   PATCH /api/admin/settings/announcements/:announcementId/toggle
 * @access  Private (Admin)
 */
const toggleAnnouncement = asyncHandler(async (req, res, next) => {
  const settings = await PlatformSettings.getSettings()

  const announcement = settings.announcements.id(req.params.announcementId)

  if (!announcement) {
    return next(new ApiError('Announcement not found', 404))
  }

  announcement.isActive = !announcement.isActive
  settings.updatedBy = req.admin.id
  await settings.save()

  return successResponse(res, {
    id: announcement._id,
    isActive: announcement.isActive,
  }, `Announcement ${announcement.isActive ? 'activated' : 'deactivated'}`)
})

/**
 * @desc    Get active announcements (public endpoint)
 * @route   GET /api/admin/settings/announcements/active
 * @access  Public
 */
const getActiveAnnouncements = asyncHandler(async (req, res, next) => {
  const settings = await PlatformSettings.getSettings()

  const now = new Date()
  const activeAnnouncements = settings.announcements.filter(
    (a) => a.isActive && (!a.expiresAt || a.expiresAt > now)
  )

  return successResponse(res, activeAnnouncements)
})

module.exports = {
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
}
