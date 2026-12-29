// Render a private Coolify service. Resolve secrets through Coolify at runtime.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const docker = (...args) =>
  execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
function verifyMigration(image, network, revision, container, run) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(container || ''))
    throw Error('Set KH_MIGRATION_CONTAINER to the completed staging job')
  const count = JSON.parse(
    readFileSync(new URL('../migrations/meta/_journal.json', import.meta.url), 'utf8'),
  ).entries.length
  const pinned = run('image', 'inspect', '--format', '{{.Id}}', image + ':' + revision)
  const info = run(
    'container',
    'inspect',
    '--format',
    '{{.Id}} {{.Image}} {{.State.Status}} {{.State.ExitCode}} {{.State.FinishedAt}} {{json .NetworkSettings.Networks}}',
    container,
  )
  const [id, used, state, exit, finished, ...networks] = info.split(' ')
  const age = Date.now() - Date.parse(finished)
  if (
    !/^[a-f0-9]{64}$/.test(id) ||
    !/^sha256:[a-f0-9]{64}$/.test(pinned) ||
    used !== pinned ||
    state !== 'exited' ||
    exit !== '0' ||
    !(age >= 0 && age < 3600000) ||
    !Object.hasOwn(JSON.parse(networks.join(' ')), network)
  )
    throw Error('Missing, stale or unsuccessful staging migration')
  const lines = run('logs', '--tail', '10', id).trim().split(/\r?\n/)
  if (
    !count ||
    lines.at(-2) !== 'Applied migrations ' + count ||
    lines.at(-1) !== 'KH_STAGE_COMPLETE ' + revision + ' ' + count
  )
    throw Error('Unverified staging migration receipt')
}
export function renderStaging(args, container, run = docker) {
  const [mode, image, network, revision, ...options] = args
  const loginRelay = options.includes('--login-relay')
  const assistant = options.includes('--assistant')
  if (
    options.some((option) => !['--assistant', '--login-relay'].includes(option) || mode !== 'run')
  )
    throw Error('Invalid staging option')
  if (
    !/^[a-f0-9]{40}$/.test(revision) ||
    !['bootstrap', 'migrate', 'run', 'restore'].includes(mode) ||
    ![image, network].every((s) => /^[a-z0-9]{24}$/.test(s))
  )
    throw Error(
      'Use bootstrap, migrate, restore or run followed by the build UUID and dependency service UUID and full commit',
    )
  if (mode === 'run') verifyMigration(image, network, revision, container, run)
  const origin = 'https://katzenherz-staging.moonwitch.art'
  const common = `    image: ${image}:${revision}
    pull_policy: never
    networks: [${network}]`
  const settings = `      KH_EXPECTED_REVISION: ${revision}
      KH_STAGE: staging
      DATABASE_URL: \${DATABASE_URL}
      ORIGIN: ${origin}
      BETTER_AUTH_SECRET: \${BETTER_AUTH_SECRET}
      SMTP_HOST: mailpit
      SMTP_PORT: '1025'
      S3_ENDPOINT: http://garage:3900
${['STAGED', 'PRIVATE', 'PUBLIC']
  .flatMap((scope) =>
    ['KEY', 'SECRET'].map((kind) => {
      const key = 'S3_' + scope + '_' + kind
      return '      ' + key + ': ${' + key + '}'
    }),
  )
  .join('\n')}`
  const services =
    mode === 'restore'
      ? `  restore:
${common}
    command: ['node','ops/backup/reset-stage.mjs']
    restart: 'no'
    volumes:
      - original:/archive:ro
    environment:
${settings}`
      : mode !== 'run'
        ? `  migrate:
${common}
    command: ['node', 'build/stage.mjs'${mode === 'bootstrap' ? ", '--fixtures'" : ''}]
    restart: 'no'
    environment:
      KH_EXPECTED_REVISION: ${revision}
      KH_STAGE: staging
      DATABASE_URL: \${MIGRATION_URL}
      KH_RUNTIME_PASSWORD: \${KH_RUNTIME_PASSWORD}`
        : `  web:
${common}
    command: ['node', 'build/index.js']
    restart: unless-stopped
    expose: ['3000']
    environment:
${settings}
      KH_STAGE_PASSWORD: \${KH_STAGE_PASSWORD}${assistant ? '\n      OPENAI_API_KEY: ${OPENAI_API_KEY}' : ''}${
        loginRelay
          ? ['SMTP_USER', 'SMTP_PASSWORD']
              .map((key) => '\n      KH_OTP_' + key + ': ${KH_OTP_' + key + '}')
              .join('')
          : ''
      }
    healthcheck:
      test: ['CMD', 'node', '-e', "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1))"]
      interval: 15s
      timeout: 6s
      retries: 5
  worker:
${common}
    command: ['node', 'build/worker.mjs']
    restart: unless-stopped
    environment:
${settings}
    healthcheck:
      test: ['CMD', 'node', '-e', "process.exit(Date.now()-require('fs').statSync('/tmp/kh-heartbeat').mtimeMs<120000?0:1)"]
      interval: 30s
      timeout: 6s
      retries: 4`
  return `services:
${services}
${mode === 'restore' ? 'volumes:\n  original:\n    external: true\n    name: kkmxkwlz3kmqhmqed89lhxgq-kh-original-v1' : ''}
networks:
  ${network}:
    name: ${network}
    external: true`
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log(renderStaging(process.argv.slice(2), process.env.KH_MIGRATION_CONTAINER))
