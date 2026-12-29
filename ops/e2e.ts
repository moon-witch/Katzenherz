import { checkVideo } from '../worker/codecs'
import { local } from './local/config'
import postgres from 'postgres'
import { execFileSync } from 'node:child_process'
const db = postgres(local.DATABASE_URL)
async function run(command: string[]) {
  const name = 'kh_test_' + crypto.randomUUID().replaceAll('-', '')
  const env = {
    ...process.env,
    KH_STATEMENT_APPROVER: '00000000-0000-4000-8000-000000000001',
    KH_INSTAGRAM_TOKEN: '',
    OPENAI_API_KEY: '',
    COOLIFY_MCP_API_KEY: '',
    DATABASE_URL: local.DATABASE_URL + '_' + name.slice(3),
  }
  await db`create database ${db(name)}`
  try {
    for (const args of [['migrate'], ['seed'], command]) {
      execFileSync('pnpm', args, { env, stdio: 'inherit' })
    }
  } finally {
    await db`drop database ${db(name)} with (force)`
  }
}

const args = process.argv.slice(2)
const browser = ['exec', 'playwright', 'test']
// Each invocation gets its own database. The workspace also launches WebKit
// from Chromium. Keep it separate from tests that consume editor write budgets.
const suites = {
  workspace: ['workspace', 'direct', 'kai', 'weekly'],
  editor: ['editor'],
  chromium: ['site-chromium'],
  webkit: ['site-webkit'],
}
const dedicated = [...suites.workspace, ...suites.editor]
async function suite(name: string) {
  const output = '--output=test-results/' + name
  if (name.startsWith('site')) {
    const project = name === 'site' ? [] : ['--project=' + name.slice(5)]
    await run([
      ...browser,
      '--grep-invert',
      '(' + dedicated.join('|') + ')\\.spec\\.ts',
      ...project,
      output,
    ])
  } else {
    await run([
      ...browser,
      name + '.spec.ts',
      ...(name === 'workspace' ? [] : ['--project=chromium']),
      output,
    ])
  }
}
try {
  if (args[0] === '--candidate') {
    if (args.length !== 1) throw Error('Unexpected candidate arguments')
    for (const name of [
      'entry',
      'member',
      'support-flow',
      'gift-preview',
      'review',
      'direct',
      'kai',
    ]) {
      const project = ['direct', 'kai'].includes(name) ? ['--project=chromium'] : []
      await run([
        ...browser,
        '/' + name + '\\.spec\\.ts$',
        ...project,
        '--output=test-results/candidate/' + name,
      ])
    }
  } else if (args[0] === 'integration') {
    await run(['exec', 'vitest', 'run', 'tests/integration', '--no-file-parallelism'])
  } else if (args[0] === '--suite') {
    const key = args[1] as keyof typeof suites
    if (args.length !== 2 || !Object.hasOwn(suites, key)) throw Error('Unknown browser suite')
    if (key === 'editor') checkVideo(true)
    for (const name of suites[key]) await suite(name)
  } else if (args.length) {
    await run([...browser, ...args])
  } else {
    checkVideo(true)
    for (const name of [...dedicated, 'site']) await suite(name)
  }
} finally {
  await db.end()
}
