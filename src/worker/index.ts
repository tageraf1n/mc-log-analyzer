import { errors } from './messages.ts'
import type { AnalysisResult, LogLine, WorkerRequest, WorkerResponse } from '../types'

const maxSize = 32 * 1024 * 1024
const maxLines = 250_000

async function readFile(file: File, filename?: string): Promise<string> {
  const gzip = /\.gz$/i.test(file.name) || /\.gz$/i.test(filename ?? '')
  if (gzip && typeof DecompressionStream === 'undefined') {
    throw new Error(errors.unsupported.ru)
  }

  const chunks: string[] = []
  const decoder = new TextDecoder()
  let bytes = 0
  try {
    const source = file.stream()
    const reader = (gzip ? source.pipeThrough(new DecompressionStream('gzip')) : source).getReader()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxSize) {
        await reader.cancel()
        break
      }
      chunks.push(decoder.decode(value, { stream: true }))
    }
  } catch {
    throw new Error(gzip ? errors.gzip.ru : errors.read.ru)
  }
  if (bytes > maxSize) throw new Error(errors.tooLarge.ru)
  chunks.push(decoder.decode())
  return chunks.join('')
}

const levelPattern = /^(?:\[[^\]]*\]\s*)*?\[(?:[^\]]*\/)?(TRACE|DEBUG|INFO|WARN|ERROR|FATAL)\]/i
const exception = /(?:^|[\s:])(?:[\w.$]*(?:Exception|Error|Throwable)\b|Caused by:|Suppressed:|Stacktrace:)/
const continuation = /^\s*(?:at\s+\S|Caused by:|Suppressed:|\.\.\.\s+\d+\s+(?:more|common frames omitted))/

export function parseLog(text: string): LogLine[] {
  if (text.length > maxSize) throw new Error(errors.tooLarge.ru)
  const lines: LogLine[] = []
  let index = 0
  let start = 0
  let trace = false
  let parts: string[] = []

  // Compare only complete events, so identical headers with different frames stay separate.
  function flush() {
    if (!parts.length) return
    const level = levelPattern.exec(parts[0])?.[1].toUpperCase()
    const message = parts.join('\n')
    const last = lines.at(-1)
    if (last && last.text === message && last.level === level) {
      last.repeatCount = (last.repeatCount ?? 1) + 1
      last.endIndex = index - 1
    } else {
      lines.push({ index: start, endIndex: index - 1, text: message, level })
    }
    parts = []
  }

  // A final newline terminates the last line. Interior blank lines retain their indices.
  for (const match of text.replace(/^\uFEFF/, '').matchAll(/([^\r\n]*)(?:\r\n?|\n|$)/g)) {
    if (!match[0]) break
    if (index >= maxLines) throw new Error(errors.tooManyLines.ru)
    const line = match[1]
    if (!(trace && continuation.test(line))) {
      flush()
      start = index
      trace = exception.test(line) || continuation.test(line)
    }
    parts.push(line)
    index++
  }
  flush()
  return lines
}

export async function handleRequest(
  request: WorkerRequest,
  analyze: (lines: LogLine[], filename?: string) => AnalysisResult,
): Promise<WorkerResponse> {
  const { id, file, filename = file?.name } = request
  try {
    const lines = parseLog(file ? await readFile(file, filename) : request.text)
    return { id, ok: true, result: analyze(lines, filename), lines }
  } catch (error) {
    return { id, ok: false, error: error instanceof Error ? error.message : errors.processing.ru }
  }
}
