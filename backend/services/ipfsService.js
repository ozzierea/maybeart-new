/**
 * IPFS Service - Upload NFT metadata to IPFS via Pinata API
 * Pinata docs: https://docs.pinata.cloud/api-reference
 */

const fs = require('fs')
const path = require('path')
const FormData = require('form-data')

const PINATA_API = 'https://api.pinata.cloud'
const PINATA_GATEWAY = 'https://gateway.pinata.cloud/ipfs'

/**
 * Get Pinata JWT from environment
 */
const getJwt = () => {
  const jwt = process.env.PINATA_JWT
  if (!jwt) {
    throw new Error('PINATA_JWT is not set in environment variables')
  }
  return jwt
}

/**
 * Upload file to IPFS using Pinata
 * @param {string} filePath - Local file path
 * @returns {Promise<string>} - IPFS CID
 */
const uploadFile = async (filePath) => {
  const jwt = getJwt()
  const fileStream = fs.createReadStream(filePath)
  const fileName = path.basename(filePath)

  const formData = new FormData()
  formData.append('file', fileStream, { filename: fileName })
  formData.append('pinataMetadata', JSON.stringify({ name: fileName }))

  const response = await fetch(`${PINATA_API}/pinning/pinFileToIPFS`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${jwt}`,
      ...formData.getHeaders(),
    },
    body: formData,
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Pinata upload failed: ${response.status} - ${errorText}`)
  }

  const data = await response.json()
  return data.IpfsHash
}

/**
 * Upload image to IPFS
 * @param {string} imagePath - Local file path to the image
 * @returns {Promise<string>} - IPFS URL of the uploaded image
 */
const uploadImage = async (imagePath) => {
  try {
    const cid = await uploadFile(imagePath)
    const ipfsUrl = `ipfs://${cid}`
    console.log(`Image uploaded to IPFS: ${ipfsUrl}`)
    return ipfsUrl
  } catch (error) {
    console.error('Error uploading image to IPFS:', error)
    throw new Error(`Failed to upload image to IPFS: ${error.message}`)
  }
}

/**
 * Upload NFT metadata to IPFS
 * @param {Object} metadata - NFT metadata object
 * @param {string} imageIpfsUrl - IPFS URL of the image
 * @returns {Promise<string>} - IPFS URL of the metadata
 */
const uploadMetadata = async (metadata, imageIpfsUrl) => {
  try {
    const jwt = getJwt()

    // Create metadata JSON following Metaplex standard
    const nftMetadata = {
      name: metadata.title,
      symbol: metadata.symbol || 'MBART',
      description: metadata.description || '',
      image: imageIpfsUrl,
      external_url: `https://maybeart.io/nft/${metadata.id || ''}`,
      attributes: metadata.attributes || [],
      properties: {
        category: metadata.category || 'image',
        files: [
          {
            uri: imageIpfsUrl,
            type: metadata.mimeType || 'image/png'
          },
          // Include additional images in files array
          ...(metadata.additionalImages || []).map(url => ({
            uri: url,
            type: 'image/jpeg'
          }))
        ],
        creators: metadata.creators || []
      },
      seller_fee_basis_points: metadata.royaltyPercent ? metadata.royaltyPercent * 100 : 500,
    }

    // Add physical art details if present
    if (metadata.physicalDetails) {
      nftMetadata.attributes.push(
        { trait_type: 'Type', value: 'Physical Art' },
        { trait_type: 'Medium', value: metadata.physicalDetails.medium || 'Unknown' },
        { trait_type: 'Year Created', value: metadata.physicalDetails.yearCreated?.toString() || 'Unknown' },
        { trait_type: 'Ships From', value: metadata.physicalDetails.shipsFrom || 'Unknown' }
      )
      if (metadata.physicalDetails.dimensions) {
        nftMetadata.attributes.push({
          trait_type: 'Dimensions',
          value: `${metadata.physicalDetails.dimensions.width}x${metadata.physicalDetails.dimensions.height} ${metadata.physicalDetails.dimensions.unit}`
        })
      }
    }

    // Add category attribute
    if (metadata.category) {
      nftMetadata.attributes.push({ trait_type: 'Category', value: metadata.category })
    }

    // Add tags as attributes
    if (metadata.tags && Array.isArray(metadata.tags)) {
      metadata.tags.forEach((tag, index) => {
        nftMetadata.attributes.push({ trait_type: `Tag ${index + 1}`, value: tag })
      })
    }

    // Upload metadata JSON to Pinata
    const response = await fetch(`${PINATA_API}/pinning/pinJSONToIPFS`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${jwt}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        pinataContent: nftMetadata,
        pinataMetadata: {
          name: `${metadata.title || 'NFT'}-metadata.json`,
        },
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Pinata metadata upload failed: ${response.status} - ${errorText}`)
    }

    const data = await response.json()
    const cid = data.IpfsHash
    const metadataUrl = `ipfs://${cid}`

    console.log(`Metadata uploaded to IPFS: ${metadataUrl}`)

    return {
      metadataUrl,
      metadata: nftMetadata
    }
  } catch (error) {
    console.error('Error uploading metadata to IPFS:', error)
    throw new Error(`Failed to upload metadata to IPFS: ${error.message}`)
  }
}

/**
 * Upload complete NFT (image + metadata) to IPFS
 * @param {string} imagePath - Local file path to the primary image
 * @param {Object} metadata - NFT metadata
 * @param {string[]} [additionalImagePaths] - Additional image file paths
 * @returns {Promise<Object>} - Object containing image and metadata IPFS URLs
 */
const uploadNFT = async (imagePath, metadata, additionalImagePaths = []) => {
  try {
    // Upload primary image first
    const imageIpfsUrl = await uploadImage(imagePath)

    // Upload additional images if any
    const additionalImageUrls = []
    for (const imgPath of additionalImagePaths) {
      try {
        const url = await uploadImage(imgPath)
        additionalImageUrls.push(url)
      } catch (err) {
        console.warn(`Failed to upload additional image ${imgPath}:`, err.message)
      }
    }

    // Get mime type for metadata
    const mimeType = getMimeType(path.basename(imagePath))

    // Add additional images to metadata for IPFS
    const metadataWithImages = {
      ...metadata,
      mimeType,
      additionalImages: additionalImageUrls,
    }

    // Upload metadata with image URL
    const { metadataUrl, metadata: fullMetadata } = await uploadMetadata(
      metadataWithImages,
      imageIpfsUrl
    )

    return {
      imageUrl: imageIpfsUrl,
      additionalImageUrls,
      metadataUrl,
      metadata: fullMetadata,
      // HTTP gateway URLs for easy access
      imageHttpUrl: ipfsToHttpUrl(imageIpfsUrl),
      metadataHttpUrl: ipfsToHttpUrl(metadataUrl),
      additionalImageHttpUrls: additionalImageUrls.map(ipfsToHttpUrl),
    }
  } catch (error) {
    console.error('Error uploading NFT to IPFS:', error)
    throw error
  }
}

/**
 * Convert IPFS URL to HTTP gateway URL
 * @param {string} ipfsUrl - IPFS URL (ipfs://...)
 * @returns {string} - HTTP gateway URL
 */
const ipfsToHttpUrl = (ipfsUrl) => {
  if (!ipfsUrl) return ''
  if (ipfsUrl.startsWith('ipfs://')) {
    const cid = ipfsUrl.replace('ipfs://', '')
    return `${PINATA_GATEWAY}/${cid}`
  }
  return ipfsUrl
}

/**
 * Get MIME type from filename
 * @param {string} filename - File name with extension
 * @returns {string} - MIME type
 */
const getMimeType = (filename) => {
  const ext = path.extname(filename).toLowerCase()
  const mimeTypes = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav'
  }
  return mimeTypes[ext] || 'application/octet-stream'
}

module.exports = {
  uploadImage,
  uploadMetadata,
  uploadNFT,
  ipfsToHttpUrl,
  getMimeType
}
