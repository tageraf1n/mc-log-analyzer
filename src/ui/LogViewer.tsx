import { Icon } from './Icons'
import { evidencePositions, viewerRows } from './evidence'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { EvidenceLine, LogLine } from '../types'

const rowHeight = 32
const levelOf = (line: LogLine) => line.level?.toUpperCase() || '—'

export function LogViewer({ lines: groups, evidence, ru }: {
  lines: LogLine[]
  evidence: EvidenceLine[]
  ru: boolean
}) {
  const lines = useMemo(() => viewerRows(groups), [groups])
  const viewport = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState('')
  const [target, setTarget] = useState<{ index: number }>()
  const levels = useMemo(() => [...new Set(lines.map(levelOf))], [lines])
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle && !level) return lines
    return lines.filter(line => (!level || levelOf(line) === level)
      && (!needle || line.text.toLowerCase().includes(needle)))
  }, [lines, level, query])
  const positions = useMemo(() => evidencePositions(lines, evidence), [lines, evidence])
  const highlighted = new Set(positions.map(i => lines[i]))
  const virtual = useVirtualizer({
    count: matches.length, getScrollElement: () => viewport.current,
    estimateSize: () => rowHeight, overscan: 8,
  })

  useLayoutEffect(() => {
    const node = viewport.current
    if (!node) return
    node.scrollLeft = 0
    if (target === undefined) {
      node.scrollTop = 0
      return
    }
    virtual.scrollToIndex(target.index, { align: 'center' })
    node.focus({ preventScroll: true })
    node.scrollIntoView({ block: 'center' })
  }, [query, level, virtual, target])

  const title = ru ? 'Строки лога' : 'Log lines'
  const format = new Intl.NumberFormat(ru ? 'ru-RU' : 'en-US')
  return <section className="viewer">
    {evidence.length > 0 && <div className="evidence">
      <div className="row">
        <h2>{ru ? 'На чём основан вывод' : 'Evidence'}</h2>
        <span>{ru ? 'Нажмите, чтобы перейти к строке' : 'Select a line to view it in context'}</span>
      </div>
      <div className="panel evidence-list">
        {evidence.map((item, i) => <button key={i} className="mono" disabled={positions[i] < 0}
          title={item.text} onClick={() => { setLevel(''); setQuery(''); setTarget({ index: positions[i] }) }}>
          <span className="number">#{item.line + 1}</span>
          <span>{item.text}</span>
          {positions[i] >= 0 && <Icon name="jump" />}
        </button>)}
      </div>
    </div>}
    {lines.length > 0 && <>
      <div className="row log-tools">
        <h2>{title} <span className="mono">{format.format(matches.length)} / {format.format(lines.length)}</span></h2>
        <div className="filters">
          <label><Icon name="search" />
            <input type="search" aria-label={ru ? 'Поиск по тексту' : 'Search log text'}
              placeholder={ru ? 'Поиск по логу' : 'Search the log'} value={query} onChange={e => { setTarget(undefined); setQuery(e.target.value) }}/>
          </label>
          <select value={level} aria-label={ru ? 'Уровень' : 'Level'} onChange={e => { setTarget(undefined); setLevel(e.target.value) }}>
            <option value="">{ru ? 'Все уровни' : 'All levels'}</option>
            {levels.map(value => <option key={value} value={value}>{value === '—' ? (ru ? 'Без уровня' : 'No level') : value}</option>)}
          </select>
        </div>
      </div>
      <div ref={viewport} role="region" aria-label={title} tabIndex={0} className="log-window panel mono" dir="ltr">
        {!matches.length && <p>{ru ? 'Совпадений нет. Измените поиск или уровень.' : 'No matches. Change your search or level.'}</p>}
        <div style={{ height: virtual.getTotalSize() }}>
          {virtual.getVirtualItems().map(row => {
            const line = matches[row.index]
            const marked = highlighted.has(line)
            return <div key={line.index} style={{ height: rowHeight, transform: `translateY(${row.start}px)` }}
              className={'log-row' + (marked ? ' marked' : '') + (line === lines[target?.index ?? -1] ? ' current' : '')}>
              <span className="number">#{line.index + 1}{line.endIndex != null && line.endIndex > line.index && '–' + (line.endIndex + 1)}</span>
              <span className="level" data-level={levelOf(line)}>{levelOf(line)}</span>
              {line.text}{(line.repeatCount ?? 1) > 1 && ' ×' + line.repeatCount}
            </div>
          })}
        </div>
      </div>
    </>}
  </section>
}
