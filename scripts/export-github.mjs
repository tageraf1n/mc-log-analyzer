import { copyFileSync, lstatSync, mkdirSync, realpathSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Only public inputs belong here. Never copy repository history or arbitrary logs.
const files = [
  '.github/workflows/pages.yml', '.gitignore', 'README.md', 'DEPLOY-GITHUB.md',
  'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts', 'index.html',
  'src/main.tsx', 'src/App.tsx', 'src/index.css', 'src/types/index.ts',
  'src/analyzer/index.ts', 'src/analyzer/forge.ts', 'src/analyzer/error-catalog.json',
  'src/analyzer/analyzer.test.mjs', 'src/worker/index.ts', 'src/worker/messages.ts',
  'src/worker/client.ts', 'src/worker/parser.worker.ts', 'src/worker/parser.test.mjs',
  'src/ui/index.ts', 'src/ui/LogAnalyzer.tsx', 'src/ui/LogViewer.tsx',
  'src/ui/Icons.tsx', 'src/ui/LogGuide.tsx', 'src/ui/analyzer.css',
  'src/ui/evidence.ts', 'src/ui/evidence.test.mjs', 'tests/fixtures.mjs',
  'samples/forge-crash-1.16.5.txt', 'samples/forge-crash-1.20.1.txt',
  'samples/fabric-latest-1.21.11.log', 'scripts/export-github.mjs',
]
const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)))
const output = resolve(process.argv[2] ?? join(root, 'github-export'))
for (const name of files) {
  const file = join(root, name)
  if (realpathSync(file) !== file || !lstatSync(file).isFile()) {
    throw new Error('Expected a regular file without symbolic links: ' + name)
  }
}
// Refuse to merge with an existing folder, including an old .git or runtime data.
mkdirSync(output)
for (const name of files) {
  const target = join(output, name)
  mkdirSync(dirname(target), { recursive: true })
  copyFileSync(join(root, name), target)
}
console.log(`Prepared ${files.length} files in ${output}`)
