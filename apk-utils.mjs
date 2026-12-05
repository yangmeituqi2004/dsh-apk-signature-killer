import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { inflateRawSync } from 'node:zlib'

const SIG_RE = /^META-INF\/(.+)\.(RSA|DSA|EC|SF)$/i

export function uvInt(buf, offset, size) {
  if (size === 2) return buf.readUInt16LE(offset)
  if (size === 4) return buf.readUInt32LE(offset)
  if (size === 8) return Number(buf.readBigUInt64LE(offset))
  throw new Error(`unsupported zip integer size ${size}`)
}

export function readZip(path) {
  const buf = readFileSync(path)
  if (buf.length < 22) throw new Error(`${path}: too small to be a ZIP`)
  let eocd = -1
  for (let p = buf.length - 22; p >= 0; p -= 1) {
    if (buf.readUInt32LE(p) === 0x06054b50) { eocd = p; break }
  }
  if (eocd < 0) throw new Error(`${path}: missing ZIP end-of-central-directory`)
  const count = buf.readUInt16LE(eocd + 10)
  let p = buf.readUInt32LE(eocd + 16)
  const entries = []
  for (let i = 0; i < count; i += 1) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error(`${path}: invalid central directory`)
    const method = buf.readUInt16LE(p + 10)
    const compSize = buf.readUInt32LE(p + 20)
    const uncompSize = buf.readUInt32LE(p + 24)
    const nameLen = buf.readUInt16LE(p + 28)
    const extraLen = buf.readUInt16LE(p + 30)
    const commentLen = buf.readUInt16LE(p + 32)
    const localOffset = buf.readUInt32LE(p + 42)
    const name = buf.subarray(p + 46, p + 46 + nameLen).toString('utf8')
    if (buf.readUInt32LE(localOffset) !== 0x04034b50) throw new Error(`${path}: invalid local header for ${name}`)
    const localNameLen = buf.readUInt16LE(localOffset + 26)
    const localExtraLen = buf.readUInt16LE(localOffset + 28)
    const dataStart = localOffset + 30 + localNameLen + localExtraLen
    entries.push({ name, method, compSize, uncompSize, dataStart })
    p += 46 + nameLen + extraLen + commentLen
  }
  return { buf, entries }
}

export function zipData(zip, entry) {
  const raw = zip.buf.subarray(entry.dataStart, entry.dataStart + entry.compSize)
  if (entry.method === 0) return raw
  if (entry.method === 8) return inflateRawSync(raw)
  throw new Error(`unsupported ZIP compression method ${entry.method} for ${entry.name}`)
}

export function writeZipLike(path, entries) {
  const locals = []
  const centrals = []
  let offset = 0
  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8')
    const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data)
    const crc = crc32(data)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(data.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(name.length, 26)
    locals.push(local, name, data)
    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(data.length, 20)
    central.writeUInt32LE(data.length, 24)
    central.writeUInt16LE(name.length, 28)
    central.writeUInt32LE(offset, 42)
    centrals.push(central, name)
    offset += local.length + name.length + data.length
  }
  const centralBuffer = Buffer.concat(centrals)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(centralBuffer.length, 12)
  eocd.writeUInt32LE(offset, 16)
  writeFileSync(path, Buffer.concat([...locals, centralBuffer, eocd]))
}

function crc32(buffer) {
  let table = crc32.table
  if (!table) {
    table = new Uint32Array(256)
    for (let i = 0; i < 256; i += 1) {
      let c = i
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      table[i] = c >>> 0
    }
    crc32.table = table
  }
  let crc = 0xffffffff
  for (const byte of buffer) crc = table[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

export function collectEntries(zip) {
  return zip.entries.map(entry => ({ name: entry.name, data: zipData(zip, entry) }))
}

export function signatureEntries(entries) {
  return entries.filter(entry => SIG_RE.test(entry.name)).map(entry => entry.name)
}

export function findPackageName(entries) {
  const manifest = entries.find(entry => entry.name === 'AndroidManifest.xml')
  if (manifest) {
    const utf16 = manifest.data.toString('utf16le')
    const match = utf16.match(/[a-z][a-z0-9_]*(\.[a-z0-9_]+){2,}/i)
    if (match) return match[0]
    const utf8 = manifest.data.toString('utf8')
    const match8 = utf8.match(/[a-z][a-z0-9_]*(\.[a-z0-9_]+){2,}/i)
    if (match8) return match8[0]
  }
  for (const entry of entries) {
    if (!/\.dex$|\.xml$|\.properties$/i.test(entry.name)) continue
    const text = entry.data.toString('latin1')
    const match = text.match(/[a-z][a-z0-9_]*(\.[a-z0-9_]+){2,}/i)
    if (match) return match[0]
  }
  return 'unknown'
}

export function checkCandidates(entries) {
  const needles = ['getPackageInfo', 'signatures', 'SigningInfo', 'ZipFile', 'openat', 'svc']
  const found = new Set()
  for (const entry of entries) {
    if (!/\.dex$|\.xml$|\.so$|\.c$|\.java$/i.test(entry.name)) continue
    const text = entry.data.toString('latin1')
    for (const needle of needles) if (text.includes(needle)) found.add(needle)
  }
  return [...found].sort()
}

export function sha256(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex')
}
