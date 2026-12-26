import { local } from './local/config'
import postgres from 'postgres'
import { execFileSync } from 'node:child_process'
const db = postgres(local.DATABASE_URL)
async function run(command: string[]) {
  const name = 'kh_test_' + crypto.randomUUID().replaceAll('-', '')
  const env = {
    ...process.env,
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
try {
  if (args[0] === 'integration') {
    await run(['exec', 'vitest', 'run', 'tests/integration', '--no-file-parallelism'])
  } else if (args.length) {
    await run([...browser, ...args])
  } else {
    // Workspace needs the original sponsorships and a fresh editor writing budget.
    // Keep its artifacts when Playwright clears the next run's output directory.
    await run([...browser, 'workspace.spec.ts', '--output=test-results/workspace'])
    await run([...browser, 'direct.spec.ts', '--project=chromium', '--output=test-results/direct'])
    await run([...browser, 'kai.spec.ts', '--project=chromium', '--output=test-results/kai'])
    await run([
      ...browser,
      '--grep-invert',
      '(workspace|kai|direct).spec.ts',
      '--output=test-results/site',
    ])
  }
} finally {
  await db.end()
}
