import { forgeCrash, hasFeatureKey, localizeForge } from './forge.ts'
import type { AnalysisResult, Culprit, DetectedEnvironment, EvidenceLine, LocalizedSummary, LogKind, LogLine, ModInfo, Severity } from '../types'
import catalog from './error-catalog.json' with { type: 'json' }

// Earlier rules win within the same log level. Compile once per worker.
const rules = catalog.map(rule => ({
  ...rule,
  pattern: rule.markers.length ? new RegExp(rule.markers.join('|'), 'i') : null,
  extract: rule.culpritExtractor ? new RegExp(rule.culpritExtractor, 'i') : null,
}))
const fallback = rules[rules.length - 1]
const description = /^\s*Description:\s*/i
const exception = /\b[\w$]*(?:Exception|Error)\b(?=:|\s*$)/
const cause = /^\s*Caused by:/

export function analyze(lines: LogLine[], filename?: string): AnalysisResult {
  const detected: DetectedEnvironment = {
    minecraftVersion: null, loader: 'unknown', javaVersion: null, os: null, modCount: 0,
  }
  let kind: LogKind = 'unknown'
  const mods = new Map<string, ModInfo>()
  let announcedLoader: DetectedEnvironment['loader'] | undefined
  let list = ''
  let first: EvidenceLine | undefined
  let desc: EvidenceLine | undefined
  let frame: EvidenceLine | undefined
  let config: EvidenceLine | undefined
  let feature: EvidenceLine | undefined
  let previous: EvidenceLine | undefined
  let hit: EvidenceLine | undefined
  let context: EvidenceLine | undefined
  let metadata: EvidenceLine | undefined
  let metadataMod: EvidenceLine | undefined
  let rule = fallback
  let rank = Infinity
  let warned = false
  let fatal = false
  const causes: EvidenceLine[] = []
  const tail: EvidenceLine[] = []
  const packs: EvidenceLine[] = []

  for (const group of Array.isArray(lines) ? lines : []) {
    if (typeof group?.text !== 'string' || !Number.isSafeInteger(group.index) || group.index < 0) continue
    let index = group.index
    for (const text of group.text.split(/\r\n?|\n/)) {
      const row = { line: index++, text }
      const s = text.trim()
      if (!s) continue
      if (/^---- Minecraft Crash Report ----/.test(s)) kind = 'crash-report'
      else if (kind !== 'crash-report') {
        if (/Minecraft Launcher|Prism Launcher|MultiMC|\[Launcher\]|launcher_log|Launching game with arguments/i.test(s)) kind = 'launcher'
        else if (kind === 'unknown' && /\[[^\]\n]+\/(?:INFO|WARN|ERROR|DEBUG|FATAL)\]|Loading Minecraft |ModLauncher running/i.test(s)) kind = 'latest.log'
      }

      detected.minecraftVersion ??= s.match(/(?:Minecraft Version:|Loading Minecraft|Starting minecraft server version|--fml.mcVersion,?|MinecraftForge v\S+ for Minecraft)\s+(\S+)/i)?.[1] ?? null
      detected.javaVersion ??= s.match(/(?:Java Version:|java version|java is version|JVM identified as .*? )\s*["']?(\d[\w.+-]*)/i)?.[1] ?? null
      detected.os ??= s.match(/^(?:Operating System|OS):\s*(.+)/i)?.[1] ?? s.match(/; OS (.+)/)?.[1] ?? null
      const loader = s.match(/(?:Loading Minecraft \S+ with |^|\] )(Forge|NeoForge|Fabric|Quilt)(?: Loader| Mods:|:| Mod Loader)/i)
      if (loader) announcedLoader = loader[1].toLowerCase() as DetectedEnvironment['loader']
      if (/\bNeoForge\b|net\.neoforged\./i.test(s) && !/^at /.test(s)) detected.loader = 'neoforge'
      else if (/Quilt Loader|quilt_loader|org\.quiltmc\./i.test(s)) detected.loader = 'quilt'
      else if (detected.loader === 'unknown' || detected.loader === 'vanilla') {
        if (/Fabric Loader|Fabric Mods:|fabricloader|net\.fabricmc\.loader/i.test(s)) detected.loader = 'fabric'
        else if (/minecraftforge|^Forge:|\bforge-\d|--fml.forgeVersion/i.test(s)) detected.loader = 'forge'
        else if (/\bvanilla\b|Is Modded: Probably not/i.test(s)) detected.loader = 'vanilla'
      }

      const loading = s.match(/Loading (\d+) mods?\b/i)
      if (loading) {
        detected.modCount = Number.isSafeInteger(Number(loading[1])) ? Number(loading[1]) : 0
        list = 'loading'
      } else if (/^Mod List:/i.test(s)) list = 'forge'
      else if (/^(Fabric|Quilt) Mods:/i.test(s)) list = 'fabric'
      else if (list === 'forge' && s.includes('|')) {
        const [source, name, id, version] = s.split('|').map(v => v.trim())
        if (id && /\.jar$/i.test(source)) mods.set(id, { id, name, version: version || null, source })
      } else {
        const mod = list === 'loading' ? s.match(/^(?:[|\\]--|-)\s+([\w.-]+)\s+(\S+)/)
          : list === 'fabric' ? text.match(/^\s+([\w.-]+):\s+(.+)\s+(\S+)$/) : null
        if (mod) {
          const id = mod[1]
          mods.set(id, { id, version: mod.at(-1)!, ...(mod[3] && { name: mod[2] }) })
        } else list = ''
        const loaded = s.match(/\b(?:Loading|Loaded) mod[: ]+([\w.-]+)\s+(?:version\s+|v)?(\d\S*)/i)
        const found = s.match(/Found (?:valid )?mod file (\S+?\.jar).*?with (?:mods?|modId[s]?) \[([^\]]+)\](?: - versions? \[([^\]]+)\])?/i)
        if (found) {
          const versions = found[3]?.split(/,\s*/)
          found[2].split(/,\s*/).forEach((id, i) => {
            mods.set(id, { id, version: versions?.[i] ?? null, source: found[1] })
          })
        }
        if (loaded) mods.set(loaded[1], { id: loaded[1], version: loaded[2] })
      }

      if (description.test(s)) {
        desc ??= row
        if (hasFeatureKey(s)) feature ??= row
      }
      if (cause.test(s)) causes.push(row)
      if (/ConfigLoadingException/.test(s)) config ??= row
      if (/^at\s/.test(s)) {
        const id = stackClass(s)
        if (id && !/^(?:java|javax|jdk|sun|cpw\.mods|org\.spongepowered|net\.(?:minecraft|minecraftforge|neoforged|fabricmc)|com\.mojang)\./.test(id)) frame ??= row
        continue
      }
      const warning = /^WARN/i.test(group.level ?? '') || /\/WARN\]|\[WARN\]/i.test(s)
      if (!warning && exception.test(s)) first ??= row
      if (/\/FATAL\]|\[FATAL\]/.test(s) || group.level === 'FATAL') fatal = true
      if (/Invalid mixin entry type/i.test(s) && !metadata) {
        metadata = row
        metadataMod = previous
      }
      if (/pack metadata/i.test(s) && packs.length < 3) packs.push(row)
      if (!/^\.\.\. \d+ more/.test(s)) {
        tail.push(row)
        if (tail.length > 4) tail.shift()
      }
      for (let i = 0; i < rules.length; i++) {
        const candidate = rules[i]
        const priority = i + (warning || candidate.severity === 'warning' ? rules.length : 0)
        if (i >= rank) break
        if (priority >= rank || !candidate.pattern?.test(s)) continue
        rank = priority
        rule = candidate
        hit = row
        context = previous
        warned = warning
        break
      }
      previous = row
    }
  }

  if (previous && kind === 'unknown' && typeof filename === 'string') {
    if (/launcher/i.test(filename)) kind = 'launcher'
    else if (/latest\.log(?:\.gz)?$/i.test(filename)) kind = 'latest.log'
  }
  if (announcedLoader) detected.loader = announcedLoader
  detected.modCount ||= mods.size
  detected.javaVersion ??= mods.get('java')?.version ?? null
  detected.minecraftVersion ??= mods.get('minecraft')?.version ?? null
  const modList = [...mods.values()]
  // Keep stronger diagnoses such as disk errors and OOM when they explain the failure.
  if (kind === 'crash-report' && detected.loader === 'forge' &&
      (!hit || warned || rule.severity === 'warning' || rule.confidence < 0.6)) {
    const rows = new Map<number, EvidenceLine>()
    for (const row of [desc, first, config, ...causes, frame, feature]) {
      if (row) rows.set(row.line, row)
    }
    const diagnosis = forgeCrash([...rows.values()].sort((a, b) => a.line - b.line),
      frame, frame && stackClass(frame.text), modList)
    if (diagnosis) return {
      version: 1, kind, detected, category: 'unknown', severity: 'fatal', mods: modList, ...diagnosis,
    }
  }
  const culprits: Culprit[] = []
  function add(kind: Culprit['kind'], id: string | undefined, row?: EvidenceLine) {
    if (id && row) culprits.push({ kind, id, evidence: row.text })
  }
  add('mod', config?.text.match(/for modid\s+([\w.-]+)/i)?.[1], config)
  if (rule.extract && hit) {
    const source = rule.extract.test(hit.text) ? hit : context
    add(rule.category === 'missing-class' ? 'class' : 'mod', source?.text.match(rule.extract)?.[1], source)
  }
  if (metadata && metadata !== hit) add('mod', metadataMod?.text.match(/The mod "([^"]+)"/i)?.[1], metadataMod)
  if (frame && (kind === 'crash-report' || (!hit && first))) add('class', stackClass(frame.text), frame)

  const evidence = new Map<number, EvidenceLine>()
  for (const row of [desc, first, config, ...causes, context, hit, metadataMod, metadata, !hit || kind === 'crash-report' ? frame : undefined, ...packs, ...(!hit ? tail : [])]) {
    if (row) evidence.set(row.line, row)
  }
  const severity: Severity = kind === 'crash-report' || fatal ? 'fatal'
    : warned ? 'warning' : !hit && first ? 'error' : rule.severity as Severity
  return {
    version: 1, kind, detected, category: rule.category as AnalysisResult['category'],
    severity, confidence: rule.confidence, culprits, mods: modList,
    evidence: [...evidence.values()].sort((a, b) => a.line - b.line),
  }
}

function stackClass(text: string) {
  return text.match(/^\s*at\s+(?:[^\s(]*\/)?([a-zA-Z_$][\w.$]+)\.[\w$<>]+\(/)?.[1]
}

export function localize(result: AnalysisResult, language: 'ru' | 'en'): LocalizedSummary {
  const forge = localizeForge(result, language)
  if (forge) return forge
  const rule = rules.find(r => r.category === result.category &&
    r.confidence === result.confidence && result.evidence.some(e => r.pattern?.test(e.text)))
    ?? rules.find(r => r.category === result.category) ?? fallback
  const details = rule === fallback ? [
    result.evidence.find(e => description.test(e.text))?.text.replace(description, ''),
    result.evidence.find(e => exception.test(e.text))?.text.trim(),
  ].filter(Boolean) : []
  return {
    title: rule.title[language],
    summary: [rule.summary[language], ...details].join(' '),
    fixes: rule.fixes.map(f => f[language]),
  }
}
