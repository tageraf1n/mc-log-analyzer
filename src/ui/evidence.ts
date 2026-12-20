import type { EvidenceLine, LogLine } from '../types'

// A virtual row has a fixed height. Give each stack frame its own source
// number, including repeated traces. Keep single-line repeats folded.
export function viewerRows(groups: LogLine[]): LogLine[] {
  const rows: LogLine[] = []
  for (const group of groups) {
    if (!group.text.includes('\n')) {
      rows.push(group)
      continue
    }
    const frames = group.text.split('\n')
    let index = group.index
    for (let i = 0; i < (group.repeatCount ?? 1); i++) {
      for (const text of frames) rows.push({ index: index++, text, level: group.level })
    }
  }
  return rows
}

export function evidencePositions(lines: LogLine[], evidence: EvidenceLine[]) {
  return evidence.map(item => lines.findIndex(
    row => row.index <= item.line && item.line <= (row.endIndex ?? row.index)
  ))
}
