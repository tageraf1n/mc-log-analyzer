import { existsSync } from 'node:fs'

// The public suite is self-contained. Run the longer local examples when available.
export const fixtures = [{ label: 'samples', folder: new URL('../samples/', import.meta.url), fabricMods: 5 }]
const local = new URL('../test-logs/', import.meta.url)
if (existsSync(new URL('forge-crash-1.16.5.txt', local))) {
  fixtures.push({ label: 'test-logs', folder: local, fabricMods: 182 })
}
