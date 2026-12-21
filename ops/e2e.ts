import { local } from './local'
import postgres from 'postgres'
import { execFileSync } from 'node:child_process'
const db = postgres(local.DATABASE_URL)
const name = 'kh_test_' + crypto.randomUUID().replaceAll('-', '')
const env = {
  ...process.env,
  OPENAI_API_KEY: '',
  COOLIFY_MCP_API_KEY: '',
  DATABASE_URL: local.DATABASE_URL + '_' + name.slice(3),
}
try {
  await db`create database ${db(name)}`
  try {
    for (const args of [
      ['migrate'],
      ['seed'],
      process.argv[2] === 'integration'
        ? ['exec', 'vitest', 'run', 'tests/integration', '--no-file-parallelism']
        : ['exec', 'playwright', 'test', ...process.argv.slice(2)],
    ]) {
      execFileSync('pnpm', args, { env, stdio: 'inherit' })
    }
  } finally {
    await db`drop database ${db(name)} with (force)`
  }
} finally {
  await db.end()
}
