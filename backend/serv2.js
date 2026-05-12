const express = require('express')
const dotenv = require('dotenv')
const helmet = require('helmet')
const morgan = require('morgan')
const cookieParser = require('cookie-parser')
const rateLimit = require('express-rate-limit')
const path = require('path')

// Load env vars
dotenv.config()

// Database connection
const connectDB = require('./config/db')

// Error handler
const { errorHandler } = require('./middleware/errorHandler')

// Auction scheduler
const { startAuctionScheduler } = require('./services/auctionScheduler')

// ============================
// WEBSITE ROUTES (will be added as we build each section)
// ============================
const authRoutes = require('./website/routes/authRoutes')
const userRoutes = require('./website/routes/userRoutes')
const nftRoutes = require('./website/routes/nftRoutes')
const auctionRoutes = require('./website/routes/auctionRoutes')
const bidRoutes = require('./website/routes/bidRoutes')
const stakingRoutes = require('./website/routes/stakingRoutes')
const tokenRoutes = require('./website/routes/tokenRoutes')
const grantRoutes = require('./website/routes/grantRoutes')
const orderRoutes = require('./website/routes/orderRoutes')
const listingRoutes = require('./website/routes/listingRoutes')
const agreementRoutes = require('./website/routes/agreementRoutes')
const royaltyShareRoutes = require('./website/routes/royaltyShareRoutes')

// ============================
// ADMIN ROUTES
// ============================
const adminAuthRoutes = require('./admin/routes/adminAuthRoutes')
const { Admin, ADMIN_ROLES } = require('./admin/models/Admin')
const adminDashboardRoutes = require('./admin/routes/dashboardRoutes')
const adminUserRoutes = require('./admin/routes/adminUserRoutes')
const adminNFTRoutes = require('./admin/routes/adminNFTRoutes')
const adminAuctionRoutes = require('./admin/routes/adminAuctionRoutes')
const adminOrderRoutes = require('./admin/routes/adminOrderRoutes')
const adminGrantRoutes = require('./admin/routes/adminGrantRoutes')
const adminTokenRoutes = require('./admin/routes/adminTokenRoutes')
const adminSettingsRoutes = require('./admin/routes/adminSettingsRoutes')

// Initialize Express
const app = express()

// Trust first proxy (Nginx)
app.set('trust proxy', 1)

// ============================
// GLOBAL MIDDLEWARE
// ============================

// CORS - Manual headers (most reliable across all Express/Node versions)
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:4500',
  process.env.ADMIN_URL || 'http://localhost:5173',
  'https://www.maybeart.io',
]

app.use((req, res, next) => {
  const origin = req.headers.origin
  if (allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
  } else if (!origin) {
    // Allow requests with no origin (curl, Postman, mobile apps)
    res.setHeader('Access-Control-Allow-Origin', allowedOrigins[0])
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.setHeader('Access-Control-Allow-Credentials', 'true')

  // Handle preflight OPTIONS request immediately
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200)
  }
  next()
})

// Body parser
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// Cookie parser
app.use(cookieParser())

// Security headers (AFTER cors so CORS headers are not overwritten)
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false, // Disable CSP - this is an API server, CSP is handled by the frontend
}))

// Request logging - both dev and production
// Dev: colored output with response time
// Prod: combined format for access logs
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'))
} else {
  app.use(morgan('combined'))
}

// Custom request logger - shows in console always
app.use((req, res, next) => {
  const start = Date.now()
  res.on('finish', () => {
    const duration = Date.now() - start
    console.log(`[API] ${req.method} ${req.originalUrl} - ${res.statusCode} (${duration}ms)`)
  })
  next()
})

// Rate limiting – global (generous for SPA that makes many API calls per page)
const limiter = rateLimit({
  windowMs: (parseInt(process.env.RATE_LIMIT_WINDOW) || 15) * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 500,
  message: {
    success: false,
    message: 'Too many requests, please try again later',
  },
})
app.use('/api', limiter)

// Stricter limiter for auth endpoints only (prevent brute-force)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: {
    success: false,
    message: 'Too many login attempts, please try again later',
  },
})
app.use('/api/auth', authLimiter)

// Serve uploaded files as static
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// ============================
// API ROUTES
// ============================

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'MaybeArt API is running',
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  })
})

// Website Routes
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/nfts', nftRoutes)
app.use('/api/auctions', auctionRoutes)
app.use('/api/bids', bidRoutes)
app.use('/api/staking', stakingRoutes)
app.use('/api/tokens', tokenRoutes)
app.use('/api/grants', grantRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/listings', listingRoutes)
app.use('/api/agreements', agreementRoutes)
app.use('/api/royalty-shares', royaltyShareRoutes)

// Admin Routes
app.use('/api/admin/auth', adminAuthRoutes)
app.use('/api/admin/dashboard', adminDashboardRoutes)
app.use('/api/admin/users', adminUserRoutes)
app.use('/api/admin/nfts', adminNFTRoutes)
app.use('/api/admin/auctions', adminAuctionRoutes)
app.use('/api/admin/orders', adminOrderRoutes)
app.use('/api/admin/grants', adminGrantRoutes)
app.use('/api/admin/tokens', adminTokenRoutes)
app.use('/api/admin/settings', adminSettingsRoutes)

// ============================
// 404 HANDLER
// ============================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  })
})

// ============================
// ERROR HANDLER (must be last)
// ============================
app.use(errorHandler)

// ============================
// START SERVER
// ============================
const PORT = process.env.PORT || 4501

// ============================
// SEED DEFAULT ADMIN
// ============================
const seedDefaultAdmin = async () => {
  try {
    const adminCount = await Admin.countDocuments()

    if (adminCount === 0) {
      // Create default admin from env variables
      const defaultAdmin = await Admin.create({
        name: process.env.ADMIN_NAME || 'Super Admin',
        email: process.env.ADMIN_EMAIL || 'admin@maybeart.io',
        password: process.env.ADMIN_PASSWORD || 'Admin@123456',
        role: ADMIN_ROLES.SUPER_ADMIN,
      })

      console.log(`
╔═══════════════════════════════════════════╗
║  DEFAULT ADMIN CREATED                    ║
╠═══════════════════════════════════════════╣
║  Email    : ${defaultAdmin.email.padEnd(28)}║
║  Password : ${(process.env.ADMIN_PASSWORD || 'Admin@123456').padEnd(28)}║
║  Role     : ${defaultAdmin.role.padEnd(28)}║
╚═══════════════════════════════════════════╝
      `)
    } else {
      console.log(`✓ Admin exists (${adminCount} admin(s) found)`)
    }
  } catch (error) {
    console.error('Error seeding admin:', error.message)
  }
}

/**
 * Generate slugs for existing NFTs and Auctions that don't have one.
 * Also regenerates auction slugs that use the old generic format.
 */
const generateMissingSlugs = async () => {
  try {
    const NFT = require('./website/models/NFT')
    const Auction = require('./website/models/Auction')

    // Generate NFT slugs
    const nftsWithoutSlug = await NFT.find({ $or: [{ slug: null }, { slug: '' }, { slug: { $exists: false } }] })
    if (nftsWithoutSlug.length > 0) {
      for (const nft of nftsWithoutSlug) {
        await nft.save().catch(() => {})
      }
      console.log(`✓ Generated slugs for ${nftsWithoutSlug.length} NFT(s)`)
    }

    // Generate Auction slugs (including old-format ones like "auction-xxxxxx" without NFT title)
    const auctionsNeedingSlugs = await Auction.find({
      $or: [
        { slug: null },
        { slug: '' },
        { slug: { $exists: false } },
        { slug: { $regex: /^auction-[a-f0-9]{6}$/ } }, // old generic format
      ]
    })
    if (auctionsNeedingSlugs.length > 0) {
      for (const auction of auctionsNeedingSlugs) {
        auction.slug = undefined // clear to trigger re-generation
        await auction.save().catch(() => {})
      }
      console.log(`✓ Generated slugs for ${auctionsNeedingSlugs.length} auction(s)`)
    }
  } catch (error) {
    console.error('Error generating slugs:', error.message)
  }
}

const startServer = async () => {
  await connectDB()

  // Seed default admin on startup
  await seedDefaultAdmin()

  // Generate slugs for existing data
  await generateMissingSlugs()

  // Start auction auto-close scheduler
  startAuctionScheduler()

  app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════╗
║       MaybeArt Backend Server             ║
╠═══════════════════════════════════════════╣
║  Environment : ${process.env.NODE_ENV.padEnd(25)}║
║  Port        : ${String(PORT).padEnd(25)}║
║  API         : http://localhost:${String(PORT).padEnd(12)}║
╚═══════════════════════════════════════════╝
    `)
  })
}

startServer()

module.exports = app
