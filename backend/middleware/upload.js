const multer = require('multer')
const path = require('path')
const fs = require('fs')
const { UPLOAD } = require('../utils/constants')
const { generateFilename } = require('../utils/helpers')

/**
 * Create multer storage for a specific folder
 * Images will be saved to: uploads/{folder}/
 */
const createStorage = (folder) => {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = path.join(__dirname, '..', 'uploads', folder)

      // Create directory if it doesn't exist
      if (!fs.existsSync(uploadPath)) {
        fs.mkdirSync(uploadPath, { recursive: true })
      }

      cb(null, uploadPath)
    },
    filename: (req, file, cb) => {
      cb(null, generateFilename(file.originalname))
    },
  })
}

/**
 * File filter - only allow images
 */
const fileFilter = (req, file, cb) => {
  if (UPLOAD.ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('Only image files are allowed (JPEG, PNG, GIF, WebP)'), false)
  }
}

/**
 * Upload middleware for NFT images (supports up to 10 images)
 * First image = cover, rest = additional angles/views
 * Saves to: uploads/nfts/
 */
const uploadNFT = multer({
  storage: createStorage(UPLOAD.FOLDERS.NFTS),
  fileFilter,
  limits: { fileSize: UPLOAD.MAX_SIZE },
}).array('images', 10)

/**
 * Upload middleware for user avatars
 * Saves to: uploads/avatars/
 */
const uploadAvatar = multer({
  storage: createStorage(UPLOAD.FOLDERS.AVATARS),
  fileFilter,
  limits: { fileSize: UPLOAD.MAX_SIZE },
}).single('avatar')

/**
 * Wrapper to handle multer errors properly
 */
const handleUpload = (uploadFn) => {
  return (req, res, next) => {
    uploadFn(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'File size exceeds the 10MB limit',
          })
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
          return res.status(400).json({
            success: false,
            message: 'Maximum 10 images allowed',
          })
        }
        return res.status(400).json({
          success: false,
          message: err.message,
        })
      }

      if (err) {
        return res.status(400).json({
          success: false,
          message: err.message,
        })
      }

      next()
    })
  }
}

/**
 * Upload middleware for dispute evidence
 * Saves to: uploads/disputes/
 */
const uploadDispute = multer({
  storage: createStorage(UPLOAD.FOLDERS.DISPUTES),
  fileFilter,
  limits: { fileSize: UPLOAD.MAX_SIZE },
}).single('image')

/**
 * File filter - allow audio files and images
 */
const audioFileFilter = (req, file, cb) => {
  if ((file.fieldname === 'image' || file.fieldname === 'images') && UPLOAD.ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true)
  } else if (file.fieldname === 'audio' && UPLOAD.ALLOWED_AUDIO_TYPES.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error(`Invalid file type for ${file.fieldname}. Images: JPEG/PNG/GIF/WebP. Audio: MP3/WAV/FLAC/AAC/OGG`), false)
  }
}

/**
 * Upload middleware for Music NFTs (cover art image + audio file)
 * Image saves to: uploads/nfts/
 * Audio saves to: uploads/music/
 */
const uploadMusicNFT = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const folder = file.fieldname === 'audio' ? UPLOAD.FOLDERS.MUSIC : UPLOAD.FOLDERS.NFTS
      const uploadPath = path.join(__dirname, '..', 'uploads', folder)
      if (!fs.existsSync(uploadPath)) {
        fs.mkdirSync(uploadPath, { recursive: true })
      }
      cb(null, uploadPath)
    },
    filename: (req, file, cb) => {
      cb(null, generateFilename(file.originalname))
    },
  }),
  fileFilter: audioFileFilter,
  limits: { fileSize: UPLOAD.MAX_AUDIO_SIZE },
}).fields([
  { name: 'image', maxCount: 1 },
  { name: 'images', maxCount: 10 },
  { name: 'audio', maxCount: 1 },
])

module.exports = {
  uploadNFT: handleUpload(uploadNFT),
  uploadAvatar: handleUpload(uploadAvatar),
  uploadDispute: handleUpload(uploadDispute),
  uploadMusicNFT: handleUpload(uploadMusicNFT),
}
