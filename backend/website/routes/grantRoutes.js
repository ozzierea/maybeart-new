const express = require('express')
const router = express.Router()

const {
  // Rounds
  getAllRounds,
  getActiveRound,
  getRoundById,
  // Applications
  applyForGrant,
  getRoundApplications,
  getMyApplications,
  getApplicationById,
  // Voting
  voteForApplication,
  getMyVoteInRound,
  getRoundLeaderboard,
} = require('../controllers/grantController')

const { protect } = require('../../middleware/auth')

const {
  roundIdParamValidator,
  idParamValidator,
  applyValidator,
  roundsQueryValidator,
  applicationsQueryValidator,
  leaderboardQueryValidator,
} = require('../validators/grantValidator')

// ============================
// ROUNDS (Public)
// ============================
router.get('/rounds', roundsQueryValidator, getAllRounds)
router.get('/rounds/active', getActiveRound)
router.get('/rounds/:id', idParamValidator, getRoundById)
router.get('/rounds/:roundId/applications', roundIdParamValidator, applicationsQueryValidator, getRoundApplications)
router.get('/rounds/:roundId/leaderboard', roundIdParamValidator, leaderboardQueryValidator, getRoundLeaderboard)

// ============================
// ROUNDS (Private)
// ============================
router.get('/rounds/:roundId/my-vote', protect, roundIdParamValidator, getMyVoteInRound)

// ============================
// APPLICATIONS (Public)
// ============================
router.get('/applications/:id', idParamValidator, getApplicationById)

// ============================
// APPLICATIONS (Private)
// ============================
router.post('/apply', protect, applyValidator, applyForGrant)
router.get('/my-applications', protect, applicationsQueryValidator, getMyApplications)

// ============================
// VOTING (Private)
// ============================
router.post('/applications/:id/vote', protect, idParamValidator, voteForApplication)

module.exports = router
