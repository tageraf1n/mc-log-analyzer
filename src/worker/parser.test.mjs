import assert from 'node:assert/strict'
import { fixtures } from '../../tests/fixtures.mjs'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { localizeWorkerError } from './messages.ts'
import { handleRequest, parseLog } from './index.ts'

test('mixed line endings, BOM, blank lines and consecutive duplicates', () => {
  const warn = '[08:27:21] [main/WARN]: retry'
  const lines = parseLog('\uFEFF' + [warn, warn, warn].join('\r\n') + '\r\r[INFO] done\n' + warn + '\n')
  assert.deepEqual(lines[0], { index: 0, endIndex: 2, repeatCount: 3, text: warn, level: 'WARN' })
  assert.deepEqual(lines.slice(1).map(l => [l.index, l.text]), [[3, ''], [4, '[INFO] done'], [5, warn]])
  assert.deepEqual(parseLog(''), [])
})

test('compare whole traces and stop at ordinary text', () => {
  const trace = '[main/ERROR]: Exception in thread "main"\n at a.b()\nCaused by: Foo\n\tat c.d()\n ... 2 more'
  const lines = parseLog([trace, trace, trace.replace('a.b', 'a.c'), 'done'].join('\n'))
  assert.deepEqual(lines[0], { index: 0, endIndex: 9, text: trace, level: 'ERROR', repeatCount: 2 })
  assert.deepEqual(lines.map(l => l.index), [0, 10, 15])
})

test('invalid gzip and missing API return errors with request id', async t => {
  const request = { id: 'bad', text: '', file: new File(['broken'], 'bad.gz') }
  const bad = await handleRequest(request, assert.fail)
  assert.equal(bad.id, 'bad')
  assert.equal(bad.ok, false)
  assert.match(bad.error, /gzip/)
  assert.match(localizeWorkerError(bad.error, 'en'), /Could not read gzip/)
  assert.equal(localizeWorkerError(bad.error, 'ru'), bad.error)
  t.mock.property(globalThis, 'DecompressionStream', undefined)
  const unsupported = await handleRequest(request, assert.fail)
  assert.equal(unsupported.ok, false)
  assert.match(unsupported.error, /вручную/)
})

test('limit inflated bytes and physical lines before analysis', async () => {
  const file = new File([gzipSync(Buffer.alloc(32 * 1024 * 1024 + 1))], 'large.gz')
  for (const input of [{ file, text: '' }, { text: '\n'.repeat(250001) }]) {
    const response = await handleRequest({ id: 'large', ...input }, assert.fail)
    assert.equal(response.ok, false)
    assert.match(response.error, /Лимит|250 000/)
  }
})

for (const { label, folder } of fixtures) {
  for (const name of ['fabric-latest-1.21.11.log', 'forge-crash-1.16.5.txt', 'forge-crash-1.20.1.txt']) {
    test(label + ' ' + name + ' as text, file and gzip', async () => {
      const bytes = await readFile(new URL(name, folder))
      const text = bytes.toString()
      const expected = parseLog(text)
      const raw = text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n')
      assert.deepEqual(expected.flatMap(l => Array(l.repeatCount ?? 1).fill(l.text)).join('\n'), raw.join('\n'))
      if (name.startsWith('forge')) {
        const trace = expected.find(l => /Exception:.*\n\s+at /.test(l.text))
        assert.ok(trace)
        assert.equal(trace.text, raw.slice(trace.index, trace.endIndex + 1).join('\n'))
        if (name.includes('1.16')) assert.match(trace.text, /\nCaused by:/)
      }
      for (const file of [undefined, new File([bytes], name), new File([gzipSync(bytes)], name + '.gz')]) {
        const input = { id: name, file, text: file ? 'ignored' : text }
        const result = {}
        const response = await handleRequest(input, (lines, filename) => {
          assert.equal(filename, file?.name)
          assert.deepEqual(lines, expected)
          return result
        })
        assert.deepEqual(response, { id: name, ok: true, lines: expected, result })
      }
    })
  }
}
