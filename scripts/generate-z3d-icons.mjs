import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const LOGO_SRC = path.join(ROOT, 'public/image/Auto3D-logo.jpg')
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 }
const ICON_FILL = 0.98

function clamp(value) {
  return Math.max(0, Math.min(255, Math.round(value)))
}

function isNearWhite(r, g, b) {
  const sat = Math.max(r, g, b) - Math.min(r, g, b)
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return luma >= 246 && sat <= 14
}

function isLogoPixel(r, g, b) {
  const sat = Math.max(r, g, b) - Math.min(r, g, b)
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
  if (luma >= 232) return false
  if (r >= 185 && g >= 225 && b >= 225) return false
  if (sat < 22) return false
  return b > r + 6 || (b >= 70 && sat >= 28)
}

function morph(mask, width, height, pick) {
  const out = new Uint8Array(mask.length)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let keep = pick === 'erode' ? 1 : 0
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx
          const ny = y + dy
          const on =
            nx >= 0 && ny >= 0 && nx < width && ny < height
              ? mask[ny * width + nx]
              : 0
          if (pick === 'erode' && !on) keep = 0
          if (pick === 'dilate' && on) keep = 1
        }
      }
      out[y * width + x] = keep
    }
  }
  return out
}

function cropTopBottom(data, width, height) {
  const rowHasContent = (y) => {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4
      if (!isNearWhite(data[i], data[i + 1], data[i + 2])) return true
    }
    return false
  }

  let top = 0
  while (top < height - 1 && !rowHasContent(top)) top += 1
  let bottom = height - 1
  while (bottom > top && !rowHasContent(bottom)) bottom -= 1

  const margin = 2
  top = Math.max(0, top - margin)
  bottom = Math.min(height - 1, bottom + margin)
  const cropHeight = bottom - top + 1
  const cropped = Buffer.alloc(width * cropHeight * 4)
  for (let y = 0; y < cropHeight; y += 1) {
    data.copy(cropped, y * width * 4, (top + y) * width * 4, (top + y + 1) * width * 4)
  }
  return { data: cropped, width, height: cropHeight }
}

function sampleCoreColor(data, core, width, height, x, y) {
  let r = 0
  let g = 0
  let b = 0
  let count = 0
  for (let dy = -3; dy <= 3; dy += 1) {
    for (let dx = -3; dx <= 3; dx += 1) {
      const nx = x + dx
      const ny = y + dy
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
      const np = ny * width + nx
      if (!core[np]) continue
      const ni = np * 4
      r += data[ni]
      g += data[ni + 1]
      b += data[ni + 2]
      count += 1
    }
  }
  if (count === 0) return null
  return [clamp(r / count), clamp(g / count), clamp(b / count)]
}

function keyWhiteClean(data, width, height) {
  const pixelCount = width * height
  let mask = new Uint8Array(pixelCount)
  for (let p = 0; p < pixelCount; p += 1) {
    const i = p * 4
    mask[p] = isLogoPixel(data[i], data[i + 1], data[i + 2]) ? 1 : 0
  }

  mask = morph(mask, width, height, 'erode')
  mask = morph(mask, width, height, 'erode')
  mask = morph(mask, width, height, 'erode')
  const core = mask
  const ring1 = morph(core, width, height, 'dilate')
  const ring2 = morph(ring1, width, height, 'dilate')

  const alpha = new Uint8Array(pixelCount)
  for (let p = 0; p < pixelCount; p += 1) {
    const i = p * 4
    const x = p % width
    const y = (p / width) | 0
    if (core[p]) {
      alpha[p] = 255
      continue
    }
    const color = sampleCoreColor(data, core, width, height, x, y)
    if (!color || !ring2[p]) {
      data[i] = 0
      data[i + 1] = 0
      data[i + 2] = 0
      alpha[p] = 0
      continue
    }
    data[i] = color[0]
    data[i + 1] = color[1]
    data[i + 2] = color[2]
    alpha[p] = ring1[p] ? 140 : 48
  }

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const p = y * width + x
      if (!core[p] && !ring2[p]) {
        data[p * 4] = 0
        data[p * 4 + 1] = 0
        data[p * 4 + 2] = 0
        data[p * 4 + 3] = 0
        continue
      }
      let sum = 0
      let weight = 0
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          const w = dx === 0 && dy === 0 ? 4 : 1
          sum += alpha[ny * width + nx] * w
          weight += w
        }
      }
      const a = clamp(sum / weight)
      const i = p * 4
      if (a < 16) {
        data[i] = 0
        data[i + 1] = 0
        data[i + 2] = 0
        data[i + 3] = 0
      } else {
        data[i + 3] = a
      }
    }
  }

  scrubWhiteFringe(data, width, height)
  return data
}

function scrubWhiteFringe(data, width, height) {
  const pixelCount = width * height
  for (let p = 0; p < pixelCount; p += 1) {
    const i = p * 4
    const a = data[i + 3]
    if (a === 0) continue
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const sat = Math.max(r, g, b) - Math.min(r, g, b)
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
    const nearWhite = luma >= 210 && sat < 40
    const pale = a < 255 && g >= 248 && b >= 248 && r >= 185
    if (!nearWhite && !pale) continue
    data[i] = 0
    data[i + 1] = 0
    data[i + 2] = 0
    data[i + 3] = 0
  }
  return data
}

function tightCrop(data, width, height) {
  let minX = width
  let minY = height
  let maxX = 0
  let maxY = 0
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] < 16) continue
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
    }
  }
  if (maxX < minX || maxY < minY) {
    return { data, width, height }
  }
  const cropW = maxX - minX + 1
  const cropH = maxY - minY + 1
  const cropped = Buffer.alloc(cropW * cropH * 4)
  for (let y = 0; y < cropH; y += 1) {
    const srcStart = ((minY + y) * width + minX) * 4
    data.copy(cropped, y * cropW * 4, srcStart, srcStart + cropW * 4)
  }
  return { data: cropped, width: cropW, height: cropH }
}

async function loadCleanMark() {
  const { data, info } = await sharp(LOGO_SRC)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const cropped = cropTopBottom(data, info.width, info.height)
  const upscaled = await sharp(cropped.data, {
    raw: { width: cropped.width, height: cropped.height, channels: 4 },
  })
    .resize(cropped.width * 2, cropped.height * 2, { kernel: 'lanczos3' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  keyWhiteClean(upscaled.data, upscaled.info.width, upscaled.info.height)
  const tight = tightCrop(upscaled.data, upscaled.info.width, upscaled.info.height)

  return sharp(tight.data, {
    raw: { width: tight.width, height: tight.height, channels: 4 },
  })
    .png()
    .toBuffer()
}

async function resizePremultiplied(input, width, height, fit = 'contain') {
  const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] / 255
    data[i] = clamp(data[i] * a)
    data[i + 1] = clamp(data[i + 1] * a)
    data[i + 2] = clamp(data[i + 2] * a)
  }

  const resized = await sharp(data, { raw: info })
    .resize(width, height, { fit, background: TRANSPARENT, kernel: 'cubic' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  for (let i = 0; i < resized.data.length; i += 4) {
    const a = resized.data[i + 3]
    if (a < 16) {
      resized.data[i] = 0
      resized.data[i + 1] = 0
      resized.data[i + 2] = 0
      resized.data[i + 3] = 0
      continue
    }
    const af = a / 255
    resized.data[i] = clamp(resized.data[i] / af)
    resized.data[i + 1] = clamp(resized.data[i + 1] / af)
    resized.data[i + 2] = clamp(resized.data[i + 2] / af)
  }
  scrubWhiteFringe(resized.data, resized.info.width, resized.info.height)

  return sharp(resized.data, { raw: resized.info }).png().toBuffer()
}

async function renderAppIconPng(mark, size, outPath) {
  const inner = Math.max(1, Math.round(size * ICON_FILL))
  const fitted = await resizePremultiplied(mark, inner, inner, 'contain')
  const meta = await sharp(fitted).metadata()
  const left = Math.floor((size - (meta.width ?? inner)) / 2)
  const top = Math.floor((size - (meta.height ?? inner)) / 2)

  await sharp({
    create: { width: size, height: size, channels: 4, background: TRANSPARENT },
  })
    .composite([{ input: fitted, top, left }])
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
    .then(({ data, info }) => {
      scrubWhiteFringe(data, info.width, info.height)
      return sharp(data, { raw: info }).png().toFile(outPath)
    })
}

async function renderSplashPng(mark, outPath) {
  const meta = await sharp(mark).metadata()
  const width = 640
  const height = Math.max(1, Math.round((width * (meta.height ?? 1)) / (meta.width ?? 1)))
  const png = await resizePremultiplied(mark, width, height, 'fill')
  await writeFile(outPath, png)
}

async function ensureDir(dir) {
  await mkdir(dir, { recursive: true })
}

async function writeIcoFromPngsAsync(pngBySize, outPath) {
  const entries = await Promise.all(
    Object.entries(pngBySize).map(async ([size, pngPath]) => {
      const pngData = await sharp(pngPath).png().toBuffer()
      const meta = await sharp(pngData).metadata()
      return {
        size: Number(size),
        data: pngData,
        width: meta.width ?? Number(size),
        height: meta.height ?? Number(size),
      }
    }),
  )

  entries.sort((a, b) => a.size - b.size)
  const count = entries.length
  const headerSize = 6 + count * 16
  let offset = headerSize
  const header = Buffer.alloc(headerSize)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(count, 4)

  const blobs = []
  for (const [index, entry] of entries.entries()) {
    const entryOffset = 6 + index * 16
    const dim = entry.width >= 256 ? 0 : entry.width
    header.writeUInt8(dim, entryOffset)
    header.writeUInt8(dim, entryOffset + 1)
    header.writeUInt8(0, entryOffset + 2)
    header.writeUInt8(0, entryOffset + 3)
    header.writeUInt16LE(1, entryOffset + 4)
    header.writeUInt16LE(32, entryOffset + 6)
    header.writeUInt32LE(entry.data.length, entryOffset + 8)
    header.writeUInt32LE(offset, entryOffset + 12)
    blobs.push(entry.data)
    offset += entry.data.length
  }

  await writeFile(outPath, Buffer.concat([header, ...blobs]))
}

async function main() {
  const appPublicImage = path.join(ROOT, 'apps/editor/public/image')
  const tauriIcons = path.join(ROOT, 'src-tauri/icons')
  const appDir = path.join(ROOT, 'apps/editor/app')
  const frontendDir = path.join(ROOT, 'src-tauri/frontend')
  const appIconSource = path.join(ROOT, 'src-tauri/app-icon.png')

  await ensureDir(appPublicImage)
  await ensureDir(tauriIcons)
  await ensureDir(appDir)
  await ensureDir(frontendDir)

  await copyFile(LOGO_SRC, path.join(appPublicImage, 'Auto3D-logo.jpg'))
  await copyFile(LOGO_SRC, path.join(tauriIcons, 'auto3d-logo.jpg'))

  const mark = await loadCleanMark()

  const splashPath = path.join(frontendDir, 'logo.png')
  await renderSplashPng(mark, splashPath)
  await copyFile(splashPath, path.join(appPublicImage, 'logo.png'))
  console.log(`wrote ${path.relative(ROOT, splashPath)}`)

  const outputs = [
    { size: 16, out: path.join(tauriIcons, 'ico-16.png') },
    { size: 24, out: path.join(tauriIcons, 'ico-24.png') },
    { size: 32, out: path.join(tauriIcons, '32x32.png') },
    { size: 48, out: path.join(tauriIcons, 'ico-48.png') },
    { size: 64, out: path.join(tauriIcons, 'ico-64.png') },
    { size: 128, out: path.join(tauriIcons, '128x128.png') },
    { size: 180, out: path.join(appDir, 'apple-icon.png') },
    { size: 256, out: path.join(tauriIcons, '128x128@2x.png') },
    { size: 512, out: path.join(appDir, 'icon.png') },
    { size: 1024, out: appIconSource },
  ]

  const icoLayers = {}
  for (const { size, out } of outputs) {
    await renderAppIconPng(mark, size, out)
    if ([16, 24, 32, 48, 64, 256].includes(size)) {
      icoLayers[size] = out
    }
    console.log(`wrote ${path.relative(ROOT, out)} (${size}px)`)
  }

  icoLayers[256] = path.join(tauriIcons, '128x128@2x.png')

  const icoPath = path.join(tauriIcons, 'icon.ico')
  await writeIcoFromPngsAsync(icoLayers, icoPath)
  await copyFile(icoPath, path.join(appDir, 'favicon.ico'))
  await copyFile(path.join(tauriIcons, '128x128@2x.png'), path.join(tauriIcons, 'icon.icns'))
  console.log(`wrote ${path.relative(ROOT, icoPath)}`)
  console.log('done')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
