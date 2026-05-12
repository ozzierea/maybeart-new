const mongoose = require('mongoose')

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI

    // Warn if URI is missing database name (would default to 'test')
    if (uri && !uri.split('?')[0].split('/').pop()) {
      console.warn('⚠ MONGODB_URI has no database name — defaulting to "maybeart"')
    }

    const conn = await mongoose.connect(uri, {
      dbName: 'maybeart', // Always use 'maybeart' database regardless of URI path
      serverSelectionTimeoutMS: 5000,
    })
    console.log(`MongoDB Connected: ${conn.connection.host} (db: ${conn.connection.name})`)
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`)
    if (process.env.NODE_ENV === 'production') {
      process.exit(1)
    } else {
      console.error('Server running without database. Connect MongoDB and restart.')
    }
  }
}

module.exports = connectDB
