import assert from 'node:assert/strict'
import { test } from 'node:test'
import { evidencePositions, viewerRows } from './evidence.ts'

test('a frame in a repeated stack trace has its own row and original number', () => {
  const rows = viewerRows([
    { index: 6, endIndex: 9, text: 'Error\n at a.b()', level: 'ERROR', repeatCount: 2 },
    { index: 10, endIndex: 11, text: 'next', repeatCount: 2 },
  ])
  assert.deepEqual(rows.map(row => row.index), [6, 7, 8, 9, 10])
  assert.equal(rows[3].text, ' at a.b()')
  assert.equal(rows[3].level, 'ERROR')
  assert.equal(rows[4].repeatCount, 2)
  assert.deepEqual(evidencePositions(rows, [{ line: 7 }, { line: 9 }, { line: 11 }]), [1, 3, 4])
})
