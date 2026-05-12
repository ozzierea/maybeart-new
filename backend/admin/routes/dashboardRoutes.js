const express = require('express')
const router = express.Router()

const {
  getDashboardStats,
  getRecentActivity,
  getChartData,
} = require('../controllers/dashboardController')

const { adminProtect } = require('../middleware/adminAuth')
const { chartQueryValidator } = require('../validators/dashboardValidator')

// All dashboard routes require admin auth
router.use(adminProtect)

router.get('/', getDashboardStats)
router.get('/recent', getRecentActivity)
router.get('/charts', chartQueryValidator, getChartData)

module.exports = router
