/**
 * Generate PWA icon PNGs from scratch using pure Node.js (no external deps).
 * Creates a purple-to-pink gradient circle with "M" letter.
 *
 * Usage: node scripts/generate-icons.js
 */
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

const PUBLIC_DIR = path.join(__dirname, '..', 'public')

// CRC32 table for PNG chunks
const crcTable = new Int32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
  }
  crcTable[n] = c
}

function crc32(buf) {
  let crc = -1
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8)
  }
  return (crc ^ -1) >>> 0
}

function makeChunk(type, data) {
  const typeData = Buffer.concat([Buffer.from(type), data])
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(typeData))
  return Buffer.concat([len, typeData, crcBuf])
}

function createPNG(size) {
  const width = size
  const height = size

  // Create RGBA pixel data
  const pixels = Buffer.alloc(width * height * 4)

  const cx = width / 2
  const cy = height / 2
  const radius = width / 2

  // Draw gradient circle
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4
      const dx = x - cx
      const dy = y - cy
      const dist = Math.sqrt(dx * dx + dy * dy)

      if (dist <= radius) {
        // Gradient from purple (#8B5CF6) to pink (#EC4899)
        const t = (x + y) / (width + height)
        const r = Math.round(0x8B + (0xEC - 0x8B) * t)
        const g = Math.round(0x5C + (0x48 - 0x5C) * t)
        const b = Math.round(0xF6 + (0x99 - 0xF6) * t)

        // Anti-aliasing at edges
        const edge = radius - dist
        const alpha = edge < 1 ? Math.round(edge * 255) : 255

        pixels[idx] = r
        pixels[idx + 1] = g
        pixels[idx + 2] = b
        pixels[idx + 3] = alpha
      } else {
        pixels[idx + 3] = 0 // transparent
      }
    }
  }

  // Draw "M" letter
  const fontSize = Math.round(size * 0.5)
  const letterWidth = Math.round(fontSize * 0.7)
  const letterHeight = Math.round(fontSize * 0.65)
  const startX = Math.round(cx - letterWidth / 2)
  const startY = Math.round(cy - letterHeight / 2)
  const thickness = Math.max(2, Math.round(size * 0.07))

  function drawRect(x0, y0, w, h) {
    for (let y = Math.max(0, y0); y < Math.min(height, y0 + h); y++) {
      for (let x = Math.max(0, x0); x < Math.min(width, x0 + w); x++) {
        const idx = (y * width + x) * 4
        if (pixels[idx + 3] > 0) {
          pixels[idx] = 255
          pixels[idx + 1] = 255
          pixels[idx + 2] = 255
          pixels[idx + 3] = 255
        }
      }
    }
  }

  // Left vertical bar
  drawRect(startX, startY, thickness, letterHeight)
  // Right vertical bar
  drawRect(startX + letterWidth - thickness, startY, thickness, letterHeight)
  // Left diagonal
  for (let i = 0; i < letterHeight / 2; i++) {
    const x = startX + thickness + Math.round(i * (letterWidth / 2 - thickness) / (letterHeight / 2))
    drawRect(x, startY + i, thickness, thickness)
  }
  // Right diagonal
  for (let i = 0; i < letterHeight / 2; i++) {
    const x = startX + letterWidth - thickness - Math.round(i * (letterWidth / 2 - thickness) / (letterHeight / 2))
    drawRect(x - thickness, startY + i, thickness, thickness)
  }

  // Create PNG raw data (filter byte 0 = None before each row)
  const rawData = Buffer.alloc(height * (1 + width * 4))
  for (let y = 0; y < height; y++) {
    rawData[y * (1 + width * 4)] = 0 // filter: None
    pixels.copy(rawData, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4)
  }

  // Compress
  const compressed = zlib.deflateSync(rawData)

  // Build PNG
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

  // IHDR
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8  // bit depth
  ihdr[9] = 6  // color type: RGBA
  ihdr[10] = 0 // compression
  ihdr[11] = 0 // filter
  ihdr[12] = 0 // interlace

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ])
}

// Generate all needed icons
const icons = [
  { name: 'icon-192x192.png', size: 192 },
  { name: 'icon-512x512.png', size: 512 },
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'favicon-32x32.png', size: 32 },
  { name: 'favicon-16x16.png', size: 16 },
]

for (const icon of icons) {
  const png = createPNG(icon.size)
  const filepath = path.join(PUBLIC_DIR, icon.name)
  fs.writeFileSync(filepath, png)
  console.log(`✓ Generated ${icon.name} (${icon.size}x${icon.size}) - ${png.length} bytes`)
}

// Also generate favicon.ico (just use the 32x32 PNG as ICO is complex)
// For simplicity, we'll keep the SVG favicon as primary
console.log('\n✓ All icons generated in public/ directory')
