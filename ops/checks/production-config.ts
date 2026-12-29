import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { webConfig, workerConfig } from '../../src/lib/server/config'

export function render(env: NodeJS.ProcessEnv) {
  const isolated = env.KH_MAIL_APPROVED === 'rehearsal'
  if (
    isolated &&
    ['KH_MAIL_FROM', 'KH_MAIL_HOST', 'KH_MAIL_USER', 'KH_MAIL_PASSWORD', 'KH_CONTACT_INBOX'].some(
      (k) => env[k],
    )
  )
    throw Error('Remove delivery bindings')
  const args = [
    'compose',
    '--env-file',
    '/dev/null',
    '--profile',
    'live',
    ...['database', 'runtime', isolated ? 'rehearsal' : 'activate'].flatMap((x) => [
      '-f',
      'ops/production/' + x + '.yaml',
    ]),
    'config',
    '--format',
    'json',
  ]
  const { services, networks } = JSON.parse(
    execFileSync('docker', args, {
      encoding: 'utf8',
      env: { ...env, PATH: process.env.PATH, HOME: process.env.HOME },
      stdio: ['ignore', 'pipe', 'pipe'],
    }),
  )
  for (const name of ['web', 'worker']) {
    const service = services[name],
      e = service.environment
    const settings = (name === 'worker' ? workerConfig : webConfig).parse(e)
    const db = new URL(settings.DATABASE_URL)
    const keys = ['STAGED', 'PRIVATE', 'PUBLIC'].map((scope) => e['S3_' + scope + '_KEY'])
    const secrets = ['STAGED', 'PRIVATE', 'PUBLIC'].map((scope) => e['S3_' + scope + '_SECRET'])
    if (
      !networks.private.internal ||
      !Object.hasOwn(service.networks, 'private') ||
      (isolated
        ? Object.keys(service.networks).length !== 1
        : !Object.hasOwn(service.networks, 'default')) ||
      db.username !== 'kh_runtime' ||
      !db.password ||
      db.hostname !== 'postgres' ||
      db.pathname !== '/kh' ||
      db.search ||
      db.hash ||
      e.KH_STAGE !== 'production' ||
      e.KH_PAUSED_CHECKOUTS !== 'all' ||
      !/^https:\/\//.test(e.S3_ENDPOINT) ||
      new Set(keys).size !== 3 ||
      new Set([
        ...secrets,
        e.BETTER_AUTH_SECRET,
        e.KH_MAIL_PASSWORD,
        env.KH_DB_PASSWORD,
        decodeURIComponent(db.password),
      ]).size !== 7 ||
      !/^[a-f0-9]{40}$/.test(e.KH_EXPECTED_REVISION) ||
      !/@sha256:[a-f0-9]{64}$/.test(service.image) ||
      !/^[a-zA-Z0-9._-]{1,80}$/.test(service.labels['kh.alert-route']) ||
      service.depends_on['base-backup'].condition !== 'service_healthy' ||
      !service.volumes.some(
        (v: { target: string; source: string }) =>
          v.target === '/media' && v.source === 'media-history',
      ) ||
      !service.healthcheck.test.length ||
      service.ports
    )
      throw Error('Unsafe deployment')
  }
}
function rehearsal() {
  const dummy: NodeJS.ProcessEnv = {
    KH_IMAGE: 'example.invalid/kh@sha256:' + '1'.repeat(64),
    KH_EXPECTED_REVISION: 'a'.repeat(40),
    KH_ALERT_ROUTE: 'dummy',
    KH_DB_PASSWORD: 'dummy-owner',
    DATABASE_URL: 'postgres://kh_runtime:dummy-runtime@postgres/kh',
    BETTER_AUTH_SECRET: 'x'.repeat(40),
    ORIGIN: 'https://www.katzenherz.ch',
    KH_MAIL_APPROVED: 'yes',
    KH_MAIL_FROM: 'test@example.invalid',
    KH_MAIL_HOST: 'smtp.example.invalid',
    KH_MAIL_USER: 'test',
    KH_MAIL_PASSWORD: 'dummy-mail',
    KH_CONTACT_INBOX: 'inbox@example.invalid',
    S3_ENDPOINT: 'https://storage.example.invalid',
  }
  for (const scope of ['STAGED', 'PRIVATE', 'PUBLIC']) {
    dummy['S3_' + scope + '_KEY'] = scope
    dummy['S3_' + scope + '_SECRET'] = scope.repeat(9)
  }
  render(dummy)
  const isolated: NodeJS.ProcessEnv = { ...dummy, KH_MAIL_APPROVED: 'rehearsal' }
  for (const key of [
    'KH_MAIL_FROM',
    'KH_MAIL_HOST',
    'KH_MAIL_USER',
    'KH_MAIL_PASSWORD',
    'KH_CONTACT_INBOX',
  ])
    delete isolated[key]
  render(isolated)
  const invalid = [
    { ...isolated, KH_PAUSED_CHECKOUTS: 'none' },
    { ...isolated, KH_MAIL_HOST: 'bad' },
    { ...isolated, KH_MAIL_APPROVED: 'yes' },
    ...Object.keys(dummy).map((k) => ({ ...dummy, [k]: '' })),
    { ...dummy, KH_MAIL_APPROVED: 'no' },
    { ...dummy, KH_PAUSED_CHECKOUTS: 'none' },
    { ...dummy, S3_PUBLIC_SECRET: dummy.S3_PRIVATE_SECRET },
    { ...dummy, DATABASE_URL: 'postgres://kh:owner@postgres/kh' },
    { ...dummy, KH_CONTACT_INBOX: 'broken' },
  ]
  for (const sample of invalid) {
    try {
      render(sample)
    } catch {
      continue
    }
    throw Error('Invalid settings accepted')
  }
  console.log('Isolated render passed. Rejected configurations', invalid.length)
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    if (process.argv[2] === '--check') {
      render(process.env)
      console.log('Production template validated')
    } else if (!process.argv[2]) rehearsal()
    else throw Error()
  } catch {
    console.error('Production configuration rejected. Review bindings privately.')
    process.exitCode = 1
  }
}
