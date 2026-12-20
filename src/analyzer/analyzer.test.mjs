import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fixtures } from '../../tests/fixtures.mjs'
import { analyze, localize } from './index.ts'
import { CATEGORY_IDS } from '../types/index.ts'
import catalog from './error-catalog.json' with { type: 'json' }

function parse(text) {
  return analyze(text.split(/\r?\n/).map((text, index) => ({ index, text })))
}

for (const { label, folder, fabricMods } of fixtures) {
  function fixture(name) {
    const text = readFileSync(new URL(name, folder), 'utf8')
    const result = parse(text)
    assert.deepEqual(analyze([{ index: 0, text }]), result)
    return result
  }

  test(label + ' Forge config crash', () => {
    const r = fixture('forge-crash-1.16.5.txt')
    assert.equal(r.kind, 'crash-report')
    assert.equal(r.detected.loader, 'forge')
    assert.equal(r.detected.minecraftVersion, '1.16.5')
    assert.equal(r.detected.javaVersion, '1.8.0_51')
    assert.match(r.detected.os, /Windows 7/)
    assert.ok(r.mods.some(m => m.id === 'kiwi' && m.version === '3.5.0'))
    assert.deepEqual(r.culprits.map(c => c.id), ['abnormals_core', 'abnormals_core-client.toml'])
    assert.match(localize(r, 'ru').summary, /abnormals_core-client.toml.*ConfigLoadingException.*синтаксис/)
    assert.match(localize(r, 'en').title, /configuration/)
    assert.ok(r.confidence > 0 && r.severity === 'fatal')
    assert.ok(r.evidence.some(e => e.text.startsWith('Caused by:')))
  })

  test(label + ' Forge feature placement crash', () => {
    const r = fixture('forge-crash-1.20.1.txt')
    assert.equal(r.detected.minecraftVersion, '1.20.1')
    assert.equal(r.detected.loader, 'forge')
    assert.match(localize(r, 'en').summary, /Feature placement.*NullPointerException/)
    assert.match(r.culprits[0].id, /BarrelBlockEntity$/)
    assert.equal(r.culprits.find(c => c.kind === 'mod').id, 'tfc')
    assert.match(localize(r, 'ru').title, /генерации мира/)
    assert.match(localize(r, 'en').summary, /TerraFirmaCraft 3.2.23/)
    assert.ok(r.evidence.some(e => e.text.includes('worldgen/placed_feature')))
    assert.ok(r.confidence > 0)
    assert.equal(r.severity, 'fatal')
  })

  test(label + ' Fabric session preserves concurrent warnings and pack errors', () => {
    const r = fixture('fabric-latest-1.21.11.log')
    assert.equal(r.kind, 'latest.log')
    assert.equal(r.detected.loader, 'fabric')
    assert.equal(r.detected.minecraftVersion, '1.21.11')
    assert.equal(r.mods.length, fabricMods)
    assert.equal(r.detected.modCount, fabricMods)
    assert.equal(r.category, 'mixin-error')
    assert.notEqual(r.severity, 'fatal')
    for (const id of ['bbm', 'iris']) assert.ok(r.culprits.some(c => c.id === id))
    for (const marker of ['Invalid mixin entry type', 'pack metadata', 'InvalidInjectionException'])
      assert.ok(r.evidence.some(e => e.text.includes(marker)))
  })
}

const samples = {
  'missing-dependency': ['ModResolutionException', 'ModLoadingException', 'Missing mandatory dependencies', "Mod A requires version 2 of B, which is missing!"],
  'mod-version-conflict': ['Incompatible mod set!', 'Mod A requires 2 of B, but only 1 is present'],
  'duplicate-mod': ['Duplicate mod id: example'],
  'wrong-loader': ['Wrong mod loader', 'not a Fabric mod'],
  'missing-class': ['java.lang.NoClassDefFoundError: foo/Bar','ClassNotFoundException: foo.Bar'],
  'mixin-error': ['InvalidInjectionException','Mixin apply failed','@Patch target not found','@ModifyArg target not found'],
  'java-version': ['UnsupportedClassVersionError: foo'],
  'out-of-memory': ['java.lang.OutOfMemoryError: Java heap space'],
  'corrupted-save': ['Corrupted chunk'],
  'graphics-driver': ['GLFW error 65542'],
  'shader-error': ['Failed to compile shader'],
  'disk-or-permission': ['java.nio.file.AccessDeniedException: save'],
  unknown: ['','\0\uFFFD','java.lang.NullPointerException: bad'],
}
for (const category of CATEGORY_IDS) test(category, () => {
  for (const sample of samples[category]) assert.equal(parse(sample).category, category)
  const entries = catalog.filter(r => r.category === category)
  assert.ok(entries.length)
  for (const entry of entries) {
    assert.ok(entry.fixes.length)
    for (const lang of ['ru', 'en'])
      for (const pair of [entry.title, entry.summary, ...entry.fixes]) assert.ok(pair[lang].trim())
  }
})

test('grouped stack preserves source lines and cause chain', () => {
  const r = analyze([{ index: 75, text: 'java.lang.RuntimeException: x\n at net.minecraft.Game.run(Game.java:1)\nCaused by: java.lang.Exception: y\nCaused by: java.lang.OutOfMemoryError' }])
  assert.deepEqual(r.evidence.map(e => e.line), [75, 77, 78])
  assert.equal(r.category, 'out-of-memory')
  assert.equal(analyze([null, {}, {index: 0, text: 42}]).category, 'unknown')
})

test('other launch markers and warning levels', () => {
  assert.equal(parse('[Launcher] Starting').kind, 'launcher')
  for (const loader of ['NeoForge', 'Quilt', 'Vanilla'])
    assert.equal(parse('Loading Minecraft 1.21 with ' + loader + ' Loader').detected.loader, loader.toLowerCase())
  assert.equal(parse('[main/WARN]: ClassNotFoundException: foo.Bar').severity, 'warning')
})

test('Forge mod discovery and grouped warning context', () => {
  const r = parse('[main/INFO] Found valid mod file demo.jar with mods [demo] - versions [1.0]')
  assert.deepEqual(r.mods, [{id: 'demo', version: '1.0', source: 'demo.jar'}])
  const w = parse('[main/WARN]: The mod "bbm" contains invalid entries\nInvalid mixin entry type')
  assert.equal(w.culprits[0].id, 'bbm')
  assert.equal(w.severity, 'warning')
})

test('missing dependency uses the required mod ID, not the word version', () => {
  const result = parse("Mod 'Example' (example) 1.0 requires version 0.100.0 or later of mod 'Fabric API' (fabric-api), which is missing!")
  assert.equal(result.category, 'missing-dependency')
  assert.deepEqual(result.culprits.map(c => c.id), ['fabric-api'])
  assert.equal(parse('Mod A requires version 2 of B, which is missing!').culprits[0].id, 'B')
  assert.equal(parse('Mod A requires any version of demo, which is missing!').culprits[0].id, 'demo')
  assert.deepEqual(parse('Mod A requires version 2, which is missing!').culprits, [])
})

const forgeHeader = '---- Minecraft Crash Report ----\nForge: 47.4.13\n'
const featureCrash = forgeHeader + 'Description: Feature placement\njava.lang.NullPointerException: missing value'
test('feature diagnosis requires a Forge report, matching description and exception', () => {
  for (const log of [featureCrash.replace('Forge:', 'Fabric Mods:'), featureCrash.replace('Feature placement', 'Rendering overlay'),
    featureCrash.replace('NullPointerException', 'IllegalStateException'), featureCrash.split('\n').slice(1).join('\n')]) {
    const r = parse(log)
    assert.equal(r.confidence, 0)
    assert.equal(localize(r, 'en').title, 'Unknown cause')
  }
  const short = parse(featureCrash)
  assert.deepEqual(short.culprits, [])
  assert.equal(localize(short, 'en').title, 'World generation failed')
})

test('an unrelated mod is not blamed when the first frame has no matching jar', () => {
  const r = parse(featureCrash + '\n at sample.world.Generator.run(X.java:1) ~[unknown.jar:1]\nMod List:\nother.jar | Other | other | 1')
  assert.deepEqual(r.culprits.map(c => c.kind), ['class'])
  assert.doesNotMatch(localize(r, 'en').summary, /Other/)
})

test('stronger causes take precedence over a Forge crash context', () => {
  const oom = parse(featureCrash + '\nCaused by: java.lang.OutOfMemoryError: Java heap space')
  assert.equal(oom.category, 'out-of-memory')
  assert.equal(localize(oom, 'en').title, 'Out of memory')
  const access = parse(forgeHeader + 'ConfigLoadingException: Failed loading config file foo.toml for modid foo\nCaused by: java.nio.file.AccessDeniedException: foo.toml')
  assert.equal(access.category, 'disk-or-permission')
  assert.equal(localize(access, 'en').title, 'Disk access error')
})

test('config diagnosis extracts the filename without including the full path', () => {
  const r = parse(forgeHeader + 'ConfigLoadingException: Failed loading config file config/demo-common.toml of type COMMON for modid demo')
  assert.match(localize(r, 'en').summary, /demo-common.toml/)
  assert.doesNotMatch(localize(r, 'en').summary, /config\/|syntax/)
  assert.deepEqual(r.culprits.map(c => c.id), ['demo', 'demo-common.toml'])
})
