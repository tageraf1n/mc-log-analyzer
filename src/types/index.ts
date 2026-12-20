// Контракт v1 заморожен. Изменения согласовываются с владельцем проекта.
export interface LogLine {
  /** Индекс первой исходной строки с нуля, сохраняется после группировки. */
  index: number
  text: string
  level?: string
  /** Последняя исходная строка включительно. По умолчанию совпадает с index. */
  endIndex?: number
  /** Число одинаковых событий подряд, включая первое. По умолчанию 1. */
  repeatCount?: number
}

export type LogKind = 'crash-report' | 'latest.log' | 'launcher' | 'unknown'

export interface DetectedEnvironment {
  minecraftVersion: string | null
  loader: 'forge' | 'fabric' | 'neoforge' | 'quilt' | 'vanilla' | 'unknown'
  javaVersion: string | null
  os: string | null
  modCount: number
}

export interface Culprit {
  kind: 'mod' | 'class' | 'file' | 'driver'
  id: string
  evidence: string
}

export interface EvidenceLine {
  /** Индекс исходной строки с нуля, как в LogLine. Для показа прибавить 1. */
  line: number
  text: string
}

export interface ModInfo {
  id: string
  name?: string
  version: string | null
  source?: string
}

export const CATEGORY_IDS = [
  'missing-dependency',
  'mod-version-conflict',
  'duplicate-mod',
  'wrong-loader',
  'missing-class',
  'mixin-error',
  'java-version',
  'out-of-memory',
  'corrupted-save',
  'graphics-driver',
  'shader-error',
  'disk-or-permission',
  'unknown',
] as const

export type CategoryId = (typeof CATEGORY_IDS)[number]
export type Severity = 'fatal' | 'error' | 'warning'

export interface AnalysisResult {
  version: 1
  kind: LogKind
  detected: DetectedEnvironment
  category: CategoryId
  severity: Severity
  /** От 0 до 1 включительно. */
  confidence: number
  culprits: Culprit[]
  evidence: EvidenceLine[]
  mods: ModInfo[]
}

export interface LocalizedSummary {
  title: string
  summary: string
  fixes: string[]
}

export interface WorkerRequest {
  id: string
  text: string
  filename?: string
  /** Если задан, Worker читает файл вместо text. Для файла передать text: ''. */
  file?: File
}

export type WorkerResponse =
  | { id: string; ok: true; result: AnalysisResult; lines?: LogLine[] }
  | { id: string; ok: false; error: string }
