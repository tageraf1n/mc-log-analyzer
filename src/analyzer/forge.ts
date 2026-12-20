import type { AnalysisResult, Culprit, EvidenceLine, LocalizedSummary, ModInfo } from '../types'

const configFailure = /\bConfigLoadingException:\s*Failed (?:loading|to load) config file\s+(.+?)(?:\s+of type\s+\w+)?\s+for mod(?:id)?\s+['"]?([\w.-]+)/i
const placement = /^\s*Description:\s*Feature placement\s*$/i
const nullPointer = /(?:^|\s|\.)NullPointerException(?=:|\s*$)/
const featureKey = /ResourceKey\[minecraft:worldgen\/(?:placed|configured)_feature\s*\/\s*([\w.:/-]+)\]/
export const hasFeatureKey = (text: string) => featureKey.test(text)

function sourceMod(frame: string, mods: ModInfo[]) {
  const id = frame.match(/\bTRANSFORMER\/([\w.-]+)@/)?.[1]
  const jar = frame.match(/\[([^\[\]]+?\.jar)(?:%|:|\])/i)?.[1]
  return mods.find(m => id ? m.id === id : jar && m.source === jar)
}

// The v1 category list has no entry for config parsing or feature placement.
// Keep the wire category neutral and recover the specific diagnosis from evidence.
export function forgeCrash(
  rows: EvidenceLine[], frame: EvidenceLine | undefined, frameClass: string | undefined, mods: ModInfo[],
): Pick<AnalysisResult, 'confidence' | 'culprits' | 'evidence'> | undefined {
  const config = rows.find(row => configFailure.test(row.text))
  const culprits: Culprit[] = []
  if (config) {
    const [, path, id] = config.text.match(configFailure)!
    const file = path.replace(/['"]/g, '').split(/[\\/]/).pop()
    culprits.push({ kind: 'mod', id, evidence: config.text })
    if (file) culprits.push({ kind: 'file', id: file, evidence: config.text })
    return { confidence: 0.95, culprits, evidence: rows }
  }
  if (!rows.some(row => placement.test(row.text)) || !rows.some(row => nullPointer.test(row.text))) return
  if (frame && frameClass) {
    const mod = sourceMod(frame.text, mods)
    culprits.push({ kind: 'class', id: frameClass, evidence: frame.text })
    if (mod) culprits.push({ kind: 'mod', id: mod.id, evidence: frame.text })
  }
  return { confidence: 0.85, culprits, evidence: rows }
}

export function localizeForge(result: AnalysisResult, language: 'ru' | 'en'): LocalizedSummary | undefined {
  if (!result.confidence || result.kind !== 'crash-report' || result.category !== 'unknown' || result.detected.loader !== 'forge') return
  const ru = language === 'ru'
  const { evidence, culprits, mods } = result
  const id = culprits.find(c => c.kind === 'mod')?.id
  const mod = id ? mods.find(m => m.id === id) : undefined
  const file = culprits.find(c => c.kind === 'file')?.id
  if (id && file && evidence.some(e => configFailure.test(e.text))) {
    const parsing = evidence.some(e => /\bParsingException\b/.test(e.text))
    const detail = parsing
      ? (ru ? ' Проверьте синтаксис файла и убедитесь, что он записан полностью.' : ' Check the syntax and make sure the file is complete.')
      : ''
    return ru ? {
      title: 'Forge не смог загрузить настройки мода',
      summary: `При чтении ${file} для мода ${id} возникла ConfigLoadingException.${detail}`,
      fixes: [
        'Закройте игру и сохраните резервную копию файла настроек.',
        'Сравните файл с рабочей копией для той же версии мода. Если копии нет, временно переименуйте файл и запустите игру, чтобы мод мог создать новый.',
        'Проверьте запуск до переноса своих настроек из резервной копии.',
      ],
    } : {
      title: 'Forge could not load a mod configuration',
      summary: `Reading ${file} for ${id} raised a ConfigLoadingException.${detail}`,
      fixes: [
        'Close the game and back up the configuration file.',
        'Compare it with a working copy for the same mod version. If none is available, temporarily rename the file and start the game so the mod can regenerate it.',
        'Check that the game starts before restoring custom settings from the backup.',
      ],
    }
  }
  if (!evidence.some(e => placement.test(e.text)) || !evidence.some(e => nullPointer.test(e.text))) return
  const feature = evidence.find(e => hasFeatureKey(e.text))?.text.match(featureKey)?.[1]
  const source = mod && [mod.name || mod.id, mod.version].filter(Boolean).join(' ')
  const context = [
    feature && (ru ? `Объект генерации — ${feature}.` : `Generated feature: ${feature}.`),
    source && (ru ? `В стеке есть код ${source}. Данных для точного вывода о виновнике недостаточно.` : `The stack includes ${source}. This alone does not establish which mod caused the crash.`),
  ].filter(Boolean).join(' ')
  return ru ? {
    title: 'Сбой при генерации мира',
    summary: `На этапе Feature placement возникла NullPointerException. Игра не смогла разместить объект в мире. ${context}`.trim(),
    fixes: [
      'Сделайте резервную копию мира. Дальнейшие проверки выполняйте на копии.',
      'Сверьте версии модов генерации мира, их зависимостей и наборов данных с версией сборки.',
      'Создайте тестовый мир с той же сборкой и тем же сидом. Проверьте, повторится ли сбой в том же месте.',
    ],
  } : {
    title: 'World generation failed',
    summary: `Feature placement failed with a NullPointerException while the game was placing an object in the world. ${context}`.trim(),
    fixes: [
      'Back up the world and run further checks on a copy.',
      'Check world generation mods, dependencies and data packs against the modpack version.',
      'Create a test world with the same modpack and seed. Check whether the crash occurs in the same location.',
    ],
  }
}
