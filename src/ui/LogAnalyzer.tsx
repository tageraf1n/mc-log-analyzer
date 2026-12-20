import { useEffect, useRef, useState } from 'react'
import type { WorkerRequest, WorkerResponse } from '../types'
import { localize } from '../analyzer'
import { analyzeLog } from '../worker/client'
import { localizeWorkerError } from '../worker/messages'
import { LogViewer } from './LogViewer'
import { GitHubMark, Icon, LogFolder, PromptMark } from './Icons'
import { example, LogGuide, SampleLog } from './LogGuide'
import './analyzer.css'

const storageKey = 'mc-log-language'
function initialLanguage() {
  try { return localStorage.getItem(storageKey) === 'en' ? 'en' : 'ru' }
  catch { return 'ru' }
}

const loaders = { forge: 'Forge', neoforge: 'NeoForge', fabric: 'Fabric', quilt: 'Quilt', vanilla: 'Vanilla', unknown: '—' }

function Summary({ response, ru }: { response: Extract<WorkerResponse, { ok: true }>; ru: boolean }) {
  const { result, lines } = response
  if (!lines?.length) return <p className="notice">{ru ? 'Лог пуст. Выберите другой файл.' : 'The log is empty. Choose another file.'}</p>
  const infoOnly = result.confidence === 0 && result.severity === 'warning' &&
    lines.some(line => line.level === 'INFO') && lines.every(line => line.level === 'INFO' || !line.text.trim())
  const summary = localize(result, ru ? 'ru' : 'en')
  const { detected, severity } = result
  const environment = [
    ['Minecraft', detected.minecraftVersion], [ru ? 'Загрузчик' : 'Loader', loaders[detected.loader]],
    ['Java', detected.javaVersion], [ru ? 'Модов' : 'Mods', detected.modCount],
  ]
  return <>
    {infoOnly ? <p className="notice">{ru
      ? 'В этом фрагменте только сообщения INFO. Если игра вылетела, попробуйте полный лог или отчёт о сбое.'
      : 'This section contains only INFO messages. If the game crashed, try the full log or crash report.'}</p>
      : <section className="panel report" aria-labelledby="diagnosis">
        <div className="report-grid">
          <div>
            <div className="signal">
              <span className={severity === 'warning' ? 'warning' : 'exception'}>{ru
                ? { warning: 'Предупреждение', error: 'Ошибка', fatal: 'Критическая ошибка' }[severity]
                : { warning: 'Warning', error: 'Error', fatal: 'Fatal error' }[severity]}</span>
              <span>{ru ? 'Уверенность' : 'Confidence'} {Math.round(result.confidence * 100)}%</span>
            </div>
            <h2 id="diagnosis">{summary.title}</h2>
            <p>{summary.summary}</p>
            {result.culprits.length > 0 && <div className="related">{result.category === 'unknown'
              ? (ru ? 'Связанные записи' : 'Related entries')
              : (ru ? 'Возможные виновники' : 'Likely culprits')}
              <code>{result.culprits.map(c => c.id).join(', ')}</code>
            </div>}
          </div>
          <div>
            <h3>{ru ? 'Как исправить' : 'How to fix it'}</h3>
            <ol>{summary.fixes.map((fix, i) => <li key={i}>{fix}</li>)}</ol>
          </div>
        </div>
        <dl className="environment">{environment.map(([name, value]) => <div key={name}>
          <dt>{name}</dt><dd className="mono">{value ?? '—'}</dd>
        </div>)}</dl>
      </section>}
    <LogViewer lines={lines} evidence={infoOnly ? [] : result.evidence} ru={ru}/>
  </>
}

export default function LogAnalyzer() {
  const [language, setLanguage] = useState<'ru' | 'en'>(initialLanguage)
  const ru = language === 'ru'
  const [mode, setMode] = useState<'file' | 'text'>('file')
  const [file, setFile] = useState<File>()
  const [text, setText] = useState('')
  const [drag, setDrag] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [busy, setBusy] = useState(false)
  const [sample, setSample] = useState(false)
  const [response, setResponse] = useState<WorkerResponse>()
  const picker = useRef<HTMLInputElement>(null)
  const resultTitle = useRef<HTMLHeadingElement>(null)
  const backTarget = useRef<HTMLHeadingElement>(null)

  useEffect(() => { document.documentElement.lang = language }, [language])
  useEffect(() => {
    if (response?.ok) {
      resultTitle.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
  }, [response])

  function changeMode(next: 'file' | 'text') {
    if (busy) return
    setMode(next)
    setInvalid(false)
    setResponse(undefined)
    setDrag(false)
  }

  function selectFile(next?: File) {
    if (busy) return
    changeMode('file')
    const valid = next && /\.(log|txt|gz)$/i.test(next.name)
    setInvalid(Boolean(next && !valid))
    setFile(valid ? next : undefined)
  }

  async function run(demo = false) {
    if (busy) return
    const input = demo ? example : mode === 'file' ? { file, filename: file?.name, text: '' } : { text }
    if (!demo && (mode === 'file' ? !file : !text.trim())) return
    const request: WorkerRequest = { ...input, id: String(Date.now()) }
    setInvalid(false)
    setBusy(true)
    setSample(demo)
    setResponse(undefined)
    try { setResponse(await analyzeLog(request)) }
    catch (error) { setResponse({ id: request.id, ok: false, error: String(error) }) }
    finally { setBusy(false) }
  }

  function returnToForm() {
    setResponse(undefined)
    setSample(false)
    requestAnimationFrame(() => {
      backTarget.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    })
  }

  const privacy = ru ? 'Лог остаётся в браузере' : 'Your log stays in this browser'
  const repositoryLabel = ru
    ? 'Репозиторий проекта на GitHub (откроется в новой вкладке)'
    : 'Project repository on GitHub (opens in a new tab)'
  const source = sample ? (ru ? 'Пример отчёта · Forge 1.20.1' : 'Sample report · Forge 1.20.1')
    : mode === 'file' ? file?.name : (ru ? 'Вставленный текст' : 'Pasted text')
  const runText = busy ? (ru ? 'Разбираем лог…' : 'Analyzing…') : (ru ? 'Разобрать лог' : 'Analyze log')

  return <div className="analyzer">
    <header className="masthead">
      <div className="shell bar">
        <a className="brand" href={window.location.href}
          aria-label={ru ? 'MC Log Analyzer — на главную' : 'MC Log Analyzer — Home'}
          onClick={event => {
            if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            returnToForm()
          }}>
          <PromptMark />MC Log Analyzer
        </a>
        <div className="control">
          <span className="privacy"><Icon name="lock" />{privacy}</span>
          <a className="github-link" href="https://github.com/tageraf1n/mc-log-analyzer"
            target="_blank" rel="noopener noreferrer" aria-label={repositoryLabel} title={repositoryLabel}>
            <GitHubMark />
          </a>
          <div className="languages" role="group" aria-label={ru ? 'Язык' : 'Language'}>
            {(['ru', 'en'] as const).map(lang => <button key={lang} lang={lang}
              aria-pressed={lang === language} aria-label={lang === 'ru' ? 'Русский' : 'English'}
              onClick={() => {
                setLanguage(lang)
                try { localStorage.setItem(storageKey, lang) } catch { /* Storage may be disabled. */ }
              }}>{lang.toUpperCase()}</button>)}
          </div>
        </div>
      </div>
    </header>
    <main className="shell" lang={language}>
      {response?.ok ? <>
        <div className="result-heading row">
          <div><h1 ref={resultTitle} tabIndex={-1}>{ru ? 'Результат разбора' : 'Analysis results'}</h1>
            <p className="source mono"><Icon name={sample || mode === 'file' ? 'file' : 'text'} />{source}</p>
          </div>
          <button className="action secondary" onClick={returnToForm}><Icon name="back" />{ru ? 'К загрузке' : 'Back to input'}</button>
        </div>
        <Summary response={response} ru={ru} />
      </> : <>
        <div className="intro">
          <h1 ref={backTarget} tabIndex={-1}>{ru ? 'Разбор логов Minecraft' : 'Minecraft log analysis'}</h1>
          <p>{ru ? 'Найдите причину сбоя в Java Edition и узнайте, что проверить в первую очередь' :
            'Find out what went wrong in Java Edition and what to check first'}</p>
        </div>
        <div className="workbench">
          <section aria-label={ru ? 'Загрузка лога' : 'Log input'} className="panel input-panel" aria-busy={busy}
            onDragOver={e => {
              if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDrag(!busy) }
            }}
            onDragLeave={e => { if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget))) setDrag(false) }}
            onDrop={e => {
              if (e.dataTransfer.files.length) { e.preventDefault(); setDrag(false); selectFile(e.dataTransfer.files[0]) }
            }}>
            <div className="modes" role="group" aria-label={ru ? 'Способ ввода' : 'Input method'}>
              <button className="mode" aria-pressed={mode === 'file'} disabled={busy} onClick={() => changeMode('file')}>
                <Icon name="upload" />{ru ? 'Загрузить файл' : 'Upload file'}
              </button>
              <button className="mode" aria-pressed={mode === 'text'} disabled={busy} onClick={() => changeMode('text')}>
                <Icon name="text" />{ru ? 'Вставить текст' : 'Paste text'}
              </button>
            </div>
            <input ref={picker} type="file" accept=".log,.txt,.gz" hidden disabled={busy}
              aria-label={ru ? 'Выбрать лог' : 'Select log'} onChange={e => {
                const next = e.target.files?.[0]
                if (next) selectFile(next)
                e.target.value = ''
              }}/>
            {mode === 'file' ? <div className={'drop-zone' + (drag ? ' dragging' : '')}
                onClick={e => { if (!file && !(e.target as Element).closest('button')) picker.current?.click() }}>
              <LogFolder />
              <h2 aria-live="polite">{drag ? (ru ? 'Отпустите файл' : 'Drop your file') : file?.name ?? (ru ? 'Перетащите лог сюда' : 'Drop your log here')}</h2>
              <p className="formats mono">{file
                ? new Intl.NumberFormat(ru ? 'ru-RU' : 'en-US', { maximumFractionDigits: 1 }).format(file.size / 1024) + (ru ? ' КиБ' : ' KiB')
                : '.log  ·  .txt  ·  .gz'}</p>
              <div className="buttons">
                {file && <button className="action secondary" disabled={busy} onClick={() => selectFile()}>
                  <Icon name="close" />{ru ? 'Убрать' : 'Remove'}
                </button>}
                <button className="action primary" disabled={busy} onClick={() => file ? run() : picker.current?.click()}>
                  {file ? runText : (ru ? 'Выбрать файл' : 'Choose file')}<Icon name={file ? 'arrow' : 'folder'}/>
                </button>
              </div>
            </div> : <div className={'paste-zone' + (drag ? ' dragging' : '')}>
              <textarea rows={7} spellCheck={false} autoCapitalize="off" autoCorrect="off" disabled={busy}
                aria-label={ru ? 'Текст лога' : 'Log text'} value={text}
                placeholder={ru ? 'Вставьте содержимое лога или отчёта о сбое…' : 'Paste the contents of a log or crash report…'}
                onChange={e => { setResponse(undefined); setText(e.target.value) }}/>
              <div className="buttons">
                <button className="action secondary" disabled={busy || !text} onClick={() => { setText(''); setResponse(undefined) }}>
                  {ru ? 'Очистить' : 'Clear'}
                </button>
                <button className="action primary" disabled={busy || !text.trim()} onClick={() => run()}>{runText}<Icon name="arrow"/></button>
              </div>
            </div>}
            <p className="accuracy-note">{ru
              ? 'По логу не всегда можно определить причину сбоя на 100%.'
              : 'A log may not reveal the cause of a crash with 100% certainty.'}</p>
            <div className="limits">
              <span>{mode === 'file' ? (ru ? 'До 32 МиБ после распаковки' : 'Up to 32 MiB uncompressed') : (ru ? 'До 33 554 432 единиц UTF-16' : 'Up to 33,554,432 UTF-16 units')}</span>
              <span>{ru ? 'До 250 000 строк' : 'Up to 250,000 lines'}</span>
            </div>
            <div className="privacy"><Icon name="lock" />{privacy}</div>
            <div role="status">{busy && (ru ? 'Читаем и разбираем лог…' : 'Reading and analyzing the log…')}</div>
            {invalid && <p className="failure" role="alert">{ru ? 'Выберите файл .log, .txt или .gz' : 'Choose a .log, .txt or .gz file'}</p>}
            {response && !response.ok && <div className="failure" role="alert">
              {localizeWorkerError(response.error, language)}
            </div>}
          </section>
          <LogGuide ru={ru} />
        </div>
        <SampleLog ru={ru} busy={busy} onTry={() => run(true)} />
      </>}
      <footer>
        <span>{ru ? 'Анализатор распознаёт' : 'Recognized environments'}</span>
        <span>Vanilla · Forge · NeoForge · Fabric · Quilt</span>
      </footer>
    </main>
  </div>
}
