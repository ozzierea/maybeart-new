const { Admin, ADMIN_ROLES } = require('../models/Admin')
const { asyncHandler, ApiError } = require('../../middleware/errorHandler')
const { successResponse } = require('../../utils/helpers')

/**
 * @desc    Admin login
 * @route   POST /api/admin/auth/login
 * @access  Public
 */
const adminLogin = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body

  // Find admin with password
  const admin = await Admin.findByCredentials(email)

  if (!admin) {
    return next(new ApiError('Invalid email or password', 401))
  }

  // Check password
  const isMatch = await admin.matchPassword(password)

  if (!isMatch) {
    return next(new ApiError('Invalid email or password', 401))
  }

  // Update last login
  admin.lastLogin = new Date()
  admin.loginHistory.push({
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.headers['user-agent'] || '',
    loginAt: new Date(),
  })

  // Keep only last 20 login records
  if (admin.loginHistory.length > 20) {
    admin.loginHistory = admin.loginHistory.slice(-20)
  }

  await admin.save()

  // Generate token
  const token = admin.generateToken()

  // Set cookie
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: parseInt(process.env.JWT_COOKIE_EXPIRE || 30) * 24 * 60 * 60 * 1000,
  }

  res.cookie('admin_token', token, cookieOptions)

  return successResponse(res, {
    admin: {
      id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      avatar: admin.avatar,
      lastLogin: admin.lastLogin,
    },
    token,
  }, 'Login successful')
})

/**
 * @desc    Get current admin profile
 * @route   GET /api/admin/auth/me
 * @access  Private (Admin)
 */
const getAdminMe = asyncHandler(async (req, res, next) => {
  const admin = await Admin.findById(req.admin.id)

  if (!admin) {
    return next(new ApiError('Admin not found', 404))
  }

  return successResponse(res, {
    id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    avatar: admin.avatar,
    isActive: admin.isActive,
    lastLogin: admin.lastLogin,
    createdAt: admin.createdAt,
  })
})

/**
 * @desc    Admin logout
 * @route   POST /api/admin/auth/logout
 * @access  Private (Admin)
 */
const adminLogout = asyncHandler(async (req, res, next) => {
  res.cookie('admin_token', '', {
    httpOnly: true,
    expires: new Date(0),
  })

  return successResponse(res, null, 'Logged out successfully')
})

/**
 * @desc    Update admin profile (own)
 * @route   PUT /api/admin/auth/profile
 * @access  Private (Admin)
 */
const updateAdminProfile = asyncHandler(async (req, res, next) => {
  const { name, email } = req.body

  const admin = await Admin.findById(req.admin.id)

  if (!admin) {
    return next(new ApiError('Admin not found', 404))
  }

  // Check if email already taken by another admin
  if (email && email !== admin.email) {
    const emailExists = await Admin.findOne({ email })
    if (emailExists) {
      return next(new ApiError('Email already in use', 400))
    }
    admin.email = email
  }

  if (name) admin.name = name.trim()

  await admin.save()

  return successResponse(res, {
    id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    avatar: admin.avatar,
  }, 'Profile updated')
})

/**
 * @desc    Change admin password (own)
 * @route   PUT /api/admin/auth/password
 * @access  Private (Admin)
 */
const changePassword = asyncHandler(async (req, res, next) => {
  const { newPassword } = req.body

  const admin = await Admin.findById(req.admin.id).select('+password')

  if (!admin) {
    return next(new ApiError('Admin not found', 404))
  }

  admin.password = newPassword
  await admin.save()

  // Generate new token
  const token = admin.generateToken()

  res.cookie('admin_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: parseInt(process.env.JWT_COOKIE_EXPIRE || 30) * 24 * 60 * 60 * 1000,
  })

  return successResponse(res, { token }, 'Password changed successfully')
})

/**
 * @desc    Create new admin (super_admin only)
 * @route   POST /api/admin/auth/create
 * @access  Private (Super Admin)
 */
const createAdmin = asyncHandler(async (req, res, next) => {
  const { name, email, password, role } = req.body

  // Check if email already exists
  const existingAdmin = await Admin.findOne({ email })

  if (existingAdmin) {
    return next(new ApiError('Admin with this email already exists', 400))
  }

  // Only super_admin can create other super_admins
  if (role === ADMIN_ROLES.SUPER_ADMIN && req.admin.role !== ADMIN_ROLES.SUPER_ADMIN) {
    return next(new ApiError('Only super admins can create other super admins', 403))
  }

  const admin = await Admin.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    role: role || ADMIN_ROLES.MODERATOR,
    createdBy: req.admin.id,
  })

  return successResponse(res, {
    id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    createdAt: admin.createdAt,
  }, 'Admin created successfully', 201)
})

/**
 * @desc    List all admins
 * @route   GET /api/admin/auth/admins
 * @access  Private (Super Admin)
 */
const listAdmins = asyncHandler(async (req, res, next) => {
  const admins = await Admin.find()
    .select('-loginHistory')
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 })

  return successResponse(res, admins, 'Admins retrieved')
})

/**
 * @desc    Deactivate an admin
 * @route   PATCH /api/admin/auth/admins/:id/deactivate
 * @access  Private (Super Admin)
 */
const deactivateAdmin = asyncHandler(async (req, res, next) => {
  const admin = await Admin.findById(req.params.id)

  if (!admin) {
    return next(new ApiError('Admin not found', 404))
  }

  // Cannot deactivate yourself
  if (admin._id.toString() === req.admin.id) {
    return next(new ApiError('Cannot deactivate your own account', 400))
  }

  // Cannot deactivate super_admin unless you're super_admin
  if (admin.role === ADMIN_ROLES.SUPER_ADMIN && req.admin.role !== ADMIN_ROLES.SUPER_ADMIN) {
    return next(new ApiError('Cannot deactivate a super admin', 403))
  }

  admin.isActive = !admin.isActive
  await admin.save()

  return successResponse(res, {
    id: admin._id,
    isActive: admin.isActive,
  }, `Admin ${admin.isActive ? 'activated' : 'deactivated'}`)
})

/**
 * @desc    Seed first super admin (one-time setup)
 * @route   POST /api/admin/auth/setup
 * @access  Public (only works if no admins exist)
 */
const setupSuperAdmin = asyncHandler(async (req, res, next) => {
  // Check if any admin exists
  const adminCount = await Admin.countDocuments()

  if (adminCount > 0) {
    return next(new ApiError('Admin setup already completed', 400))
  }

  const { name, email, password } = req.body

  const admin = await Admin.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    role: ADMIN_ROLES.SUPER_ADMIN,
  })

  const token = admin.generateToken()

  return successResponse(res, {
    admin: {
      id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
    token,
  }, 'Super admin created successfully', 201)
})

module.exports = {
  adminLogin,
  getAdminMe,
  adminLogout,
  updateAdminProfile,
  changePassword,
  createAdmin,
  listAdmins,
  deactivateAdmin,
  setupSuperAdmin,
}
