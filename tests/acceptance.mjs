// End-to-end acceptance against a real APK using the plugin's registered tools.
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const target = process.argv[2]
if (!target) {
  console.error('usage: node tests/acceptance.mjs <apk-path>')
  process.exit(2)
}

const tools = []
const ctx = {
  tools: { register: (def) => { tools.push(def); return () => {} } },
  skills: {
    registerProvider: () => () => {},
    register: () => () => {},
  },
}
const module = await import(pathToFileURL(join(process.cwd(), 'index.js')).href)
module.apply(ctx, {})
const byName = (name) => tools.find((t) => t.name === name)

const info = await byName('apk_signature_killer_info').execute({ apkPath: target }, {})
console.log('=== INFO ===\n' + info)

const analyze = await byName('apk_signature_killer_analyze').execute({ apkPath: target }, {})
console.log('\n=== ANALYZE ===\n' + analyze)

const out = join(mkdtempSync(join(tmpdir(), 'ask-accept-')), 'app.nosig.apk')
const patch = await byName('apk_signature_killer_patch').execute({
  apkPath: target,
  outputPath: out,
  strategy: 'strip-signature',
}, {})
console.log('\n=== PATCH ===\n' + patch)

const verify = await byName('apk_signature_killer_verify').execute({ apkPath: out }, {})
console.log('\n=== VERIFY ===\n' + verify)
