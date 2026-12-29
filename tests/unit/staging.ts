import { readFileSync } from 'node:fs'
import { renderStaging } from '../../ops/staging-runtime.mjs'
const count = JSON.parse(readFileSync('migrations/meta/_journal.json', 'utf8')).entries.length
const revision = 'c'.repeat(40)
const network = 'b'.repeat(24)
const image = 'sha256:' + '1'.repeat(64)
export function stage(options: string[] = [], override: Record<string, string> = {}) {
  const output: Record<string, string> = {
    image,
    container: [
      '2'.repeat(64),
      image,
      'exited',
      '0',
      new Date().toISOString(),
      JSON.stringify({ [network]: {} }),
    ].join(' '),
    logs: 'Applied migrations ' + count + '\nKH_STAGE_COMPLETE ' + revision + ' ' + count,
    ...override,
  }
  return renderStaging(
    ['run', 'a'.repeat(24), network, revision, ...options],
    'migration',
    (cmd: string) => output[cmd],
  )
}
