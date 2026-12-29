import { expect, test } from 'vitest'
import { migrateOnce } from '../../ops/production/migrate.mjs'
const id = 'c'.repeat(64)
const settings = {
  image: 'sha256:' + '1'.repeat(64),
  revision: 'a'.repeat(40),
  digest: 'sha256:' + '2'.repeat(64),
  count: 65,
  network: 'test_private',
  owner: 'fixture-owner',
  runtime: 'b'.repeat(64),
}
test.each([
  'success',
  'public',
  'missing',
  'disappeared',
  'failed',
  'stale',
  'wrong-count',
  'cleanup',
  'privileged',
  'no-output',
])('migration evidence %s', (scenario) => {
  const calls: string[][] = []
  function command(args: string[], input?: string) {
    calls.push(args)
    switch (args[0]) {
      case 'network':
        return JSON.stringify([{ Internal: scenario !== 'public' }])
      case 'image':
        return JSON.stringify([
          {
            Id: settings.image,
            Config: {
              Env: ['KH_IMAGE_REVISION=' + settings.revision],
              Labels: {
                'org.opencontainers.image.revision': settings.revision,
                'art.moonwitch.source': settings.digest,
              },
            },
          },
        ])
      case 'create':
        return scenario === 'missing' ? '' : id
      case 'start':
        expect(JSON.parse(input!)).toEqual({ owner: settings.owner, runtime: settings.runtime })
        return scenario === 'no-output'
          ? ''
          : JSON.stringify({
              revision: scenario === 'stale' ? '0'.repeat(40) : settings.revision,
              applied: scenario === 'wrong-count' ? 64 : 65,
              restricted: scenario !== 'privileged',
            })
      case 'container':
        return JSON.stringify(
          scenario === 'disappeared'
            ? []
            : [
                {
                  Id: id,
                  Image: settings.image,
                  State: { Status: 'exited', ExitCode: scenario === 'failed' ? 1 : 0 },
                },
              ],
        )
      case 'rm':
        return scenario === 'cleanup' ? '' : id
      default:
        throw Error()
    }
  }
  const invoke = () => migrateOnce(settings, command)
  if (scenario === 'success') expect(invoke()).toMatchObject({ restricted: true, applied: 65 })
  else expect(invoke).toThrow()
  if (!['public', 'missing'].includes(scenario)) expect(calls.at(-1)).toEqual(['rm', '-fv', id])
  expect(JSON.stringify(calls)).not.toContain(settings.owner)
  expect(JSON.stringify(calls)).not.toContain(settings.runtime)
})
