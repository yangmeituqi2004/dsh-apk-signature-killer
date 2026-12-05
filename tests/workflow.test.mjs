import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import test from 'node:test'

const pluginUrl = pathToFileURL(join(process.cwd(), 'index.js')).href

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

function buildZip(entries) {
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
    local.writeUInt16LE(0, 6)
    local.writeUInt16LE(0, 8)
    local.writeUInt16LE(0, 10)
    local.writeUInt16LE(0, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(data.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(name.length, 26)
    local.writeUInt16LE(0, 28)
    locals.push(local, name, data)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(0, 8)
    central.writeUInt16LE(0, 10)
    central.writeUInt16LE(0, 12)
    central.writeUInt16LE(0, 14)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(data.length, 20)
    central.writeUInt32LE(data.length, 24)
    central.writeUInt16LE(name.length, 28)
    central.writeUInt16LE(0, 30)
    central.writeUInt16LE(0, 32)
    central.writeUInt16LE(0, 34)
    central.writeUInt16LE(0, 36)
    central.writeUInt32LE(0, 38)
    central.writeUInt32LE(offset, 42)
    centrals.push(central, name)
    offset += local.length + name.length + data.length
  }
  const centralBuffer = Buffer.concat(centrals)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(0, 4)
  eocd.writeUInt16LE(0, 6)
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(centralBuffer.length, 12)
  eocd.writeUInt32LE(offset, 16)
  eocd.writeUInt16LE(0, 20)
  return Buffer.concat([...locals, centralBuffer, eocd])
}

function createHarness() {
  const tools = []
  const providers = []
  const runtimes = []
  const ctx = {
    tools: { register: (definition) => { tools.push(definition); return () => {} } },
    skills: {
      registerProvider: (factory) => {
        const provider = factory({ signal: new AbortController().signal, invalidate() {} })
        providers.push(provider)
        return () => {}
      },
      register: (definition) => { runtimes.push(definition); return () => {} },
    },
  }
  return { ctx, tools, providers, runtimes }
}

function toolByName(tools, name) {
  const tool = tools.find((item) => item.name === name)
  assert.ok(tool, `missing tool ${name}`)
  return tool
}

test('plugin registers skill provider and workflow tools', async () => {
  const { ctx, tools, providers } = createHarness()
  const module = await import(pluginUrl)
  module.apply(ctx, {})

  const names = tools.map((tool) => tool.name)
  for (const expected of [
    'apk_signature_killer_info',
    'apk_signature_killer_source',
    'apk_signature_killer_analyze',
    'apk_signature_killer_patch',
    'apk_signature_killer_verify',
  ]) {
    assert.ok(names.includes(expected), `missing ${expected}`)
  }

  assert.equal(providers.length, 1)
  const candidates = await providers[0].list({ cwd: process.cwd() })
  const candidate = candidates.find((item) => item.name === 'apk-signature-killer')
  assert.ok(candidate, 'missing apk-signature-killer skill')
  assert.match(candidate.description, /^Use when /)
  const definition = await providers[0].get(candidate, { cwd: process.cwd() })
  assert.match(definition.content, /apk_signature_killer_analyze/)
  assert.match(definition.content, /apk_signature_killer_patch/)
})

test('info and analyze turn an APK path into a concrete workflow', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ask-info-'))
  const innerApk = buildZip([
    { name: 'META-INF/MANIFEST.MF', data: 'Manifest-Version: 1.0' },
    { name: 'classes.dex', data: 'com.fixture.app' },
  ])
  const apkPath = join(dir, 'fixture.apk')
  writeFileSync(apkPath, buildZip([
    { name: 'META-INF/MANIFEST.MF', data: 'Manifest-Version: 1.0' },
    { name: 'META-INF/CERT.RSA', data: 'fixture-certificate' },
    { name: 'classes.dex', data: 'getPackageInfo signatures verify Signature com.fixture.app' },
    { name: 'assets/SignatureKiller/origin.apk', data: innerApk },
  ]))

  const { ctx, tools } = createHarness()
  const module = await import(pluginUrl)
  module.apply(ctx, {})

  const info = await toolByName(tools, 'apk_signature_killer_info').execute({ apkPath }, {})
  assert.match(info, /apk_signature_killer_analyze/)
  assert.match(info, /com\.fixture\.app/)

  const analyze = await toolByName(tools, 'apk_signature_killer_analyze').execute({ apkPath }, {})
  assert.match(analyze, /assets\/SignatureKiller\/origin\.apk/)
  assert.match(analyze, /META-INF\/CERT\.RSA/)
  assert.match(analyze, /signature-check candidates/i)
})

test('patch restores embedded original APK and verify confirms it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ask-patch-'))
  const innerApk = buildZip([
    { name: 'META-INF/MANIFEST.MF', data: 'Manifest-Version: 1.0' },
    { name: 'META-INF/CERT.RSA', data: 'original-certificate' },
    { name: 'classes.dex', data: 'com.fixture.app original' },
  ])
  const apkPath = join(dir, 'wrapped.apk')
  writeFileSync(apkPath, buildZip([
    { name: 'AndroidManifest.xml', data: Buffer.from('com.fixture.app', 'utf16le') },
    { name: 'classes.dex', data: 'verify Signature getPackageInfo' },
    { name: 'assets/SignatureKiller/origin.apk', data: innerApk },
  ]))

  const { ctx, tools } = createHarness()
  const module = await import(pluginUrl)
  module.apply(ctx, {})

  const outputPath = join(dir, 'wrapped.nosig.apk')
  const patch = await toolByName(tools, 'apk_signature_killer_patch').execute({
    apkPath,
    outputPath,
    strategy: 'restore-embedded',
  }, {})
  assert.match(patch, /\[OK\]/)
  assert.ok(readFileSync(outputPath).equals(innerApk))

  const verify = await toolByName(tools, 'apk_signature_killer_verify').execute({ apkPath: outputPath }, {})
  assert.match(verify, /\[OK\]/)
  assert.match(verify, /META-INF\/CERT\.RSA/)
})
