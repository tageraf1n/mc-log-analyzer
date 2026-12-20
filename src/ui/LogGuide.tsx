/// <reference types="vite/client" />
import report from '../../samples/forge-crash-1.20.1.txt?raw'
import { Icon } from './Icons'

export const example = { text: report, filename: 'forge-crash-1.20.1.txt' }
const preview = report.split(/\r?\n/).slice(1, 4)

export function LogGuide({ ru }: { ru: boolean }) {
  const sources = [
    { icon: 'file', name: 'logs/latest.log', hint: ru
      ? 'Журнал последнего запуска игры или сервера. Начните с него, если причина сбоя неясна'
      : 'The latest game or server session. Start here if you’re unsure what went wrong' },
    { icon: 'crash', name: 'crash-reports/crash-*.txt', hint: ru
      ? 'Если игра вылетела, выберите отчёт за нужную дату и время'
      : 'After a crash, choose the report matching the date and time of the failure' },
    { icon: 'archive', name: 'logs/*.log.gz', hint: ru
      ? 'Логи прошлых запусков. Браузер сам распакует архив gzip'
      : 'Previous sessions. The browser decompresses gzip files for you' },
    { icon: 'terminal', name: ru ? 'Журнал лаунчера' : 'Launcher log', hint: ru
      ? 'Если игра не открылась, вставьте текст из Minecraft Launcher, Prism Launcher или MultiMC'
      : 'If the game never opened, paste output from Minecraft Launcher, Prism Launcher or MultiMC' },
  ] as const
  return <aside className="guide" aria-labelledby="guide-title">
    <h2 id="guide-title">{ru ? 'Какой лог выбрать?' : 'Which log should I use?'}</h2>
    <dl>{sources.map(({ icon, name, hint }) => <div key={icon}>
      <dt><Icon name={icon} /><span className={icon === 'terminal' ? '' : 'mono'}>{name}</span></dt>
      <dd>{hint}</dd>
    </div>)}</dl>
    <details>
      <summary><Icon name="folder" />{ru ? 'Где найти эти файлы?' : 'Where are these files?'}<Icon name="down" /></summary>
      <p>{ru
        ? 'Откройте в лаунчере папку нужной сборки или профиля. Обычно это .minecraft. Внутри найдите logs или crash-reports. Для сервера проверьте папку, из которой его запускаете.'
        : 'Open the game directory for your profile or instance in the launcher. Look for logs and crash-reports there. For a standard installation, check .minecraft. For a server, check its working directory.'}</p>
    </details>
  </aside>
}

export function SampleLog({ ru, busy, onTry }: { ru: boolean; busy: boolean; onTry: () => void }) {
  return <section className="sample panel" aria-labelledby="sample-title">
    <div className="row">
      <h2 id="sample-title">{ru ? 'Пример отчёта' : 'Sample crash report'}<span className="mono">Forge 1.20.1</span></h2>
      <button className="action" disabled={busy} onClick={onTry}><Icon name="play" />{ru ? 'Разобрать пример' : 'Analyze sample'}</button>
    </div>
    <div className="sample-code mono" dir="ltr">
      {preview.map((line, i) => <div key={i}>
        <span className="number" aria-hidden="true">#{i + 2}</span>
        <span>{i === 1 ? <><span className="exception">{line.split(':')[0]}</span>{line.slice(line.indexOf(':'))}</> : line}</span>
      </div>)}
    </div>
  </section>
}
