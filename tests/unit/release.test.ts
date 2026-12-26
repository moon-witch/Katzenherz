import { execFileSync } from 'node:child_process'
import { expect, test } from 'vitest'
import { assertRevision } from '../../src/lib/server/release'
const rev = 'c'.repeat(40)
const digest = 'sha256:' + '1'.repeat(64)
test('release renders a packaged image and one revision for all three commands', () => {
  const render = (...args: string[]) => execFileSync(process.execPath, args, { encoding: 'utf8' })
  const image = render('ops/release-image.mjs', rev, digest)
  expect(image).toContain('art.moonwitch.source="' + digest + '"')
  expect(image).toContain('ENV KH_IMAGE_REVISION=' + rev)
  expect(image).toContain('RUN node ops/pack-catalogue.mjs')
  expect(image).not.toContain('COPY src src')
  for (const mode of ['bootstrap', 'migrate', 'run']) {
    const runtime = render('ops/staging-runtime.mjs', mode, 'a'.repeat(24), 'b'.repeat(24), rev)
    expect(runtime.match(/image: /g)).toHaveLength(mode === 'run' ? 2 : 1)
    expect(runtime).not.toContain(':latest')
    expect(runtime).toContain('a'.repeat(24) + ':' + rev)
    expect(runtime).toContain('KH_EXPECTED_REVISION: ' + rev)
  }
  expect(() => assertRevision({ KH_EXPECTED_REVISION: rev, KH_IMAGE_REVISION: 'other' })).toThrow()
})

test('verified release sources install frozen dependencies before copying app content', () => {
  const sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
  for (const input of ['--public', digest]) {
    const image = execFileSync(process.execPath, ['ops/release-image.mjs', sha, input], {
      encoding: 'utf8',
    })
    expect(image).toContain('AS base')
    expect(image).toContain('FROM base AS source')
    expect(image).toContain(
      [
        'FROM base AS build',
        'COPY --from=source /app/package.json /app/pnpm-lock.yaml ./',
        'RUN pnpm install --frozen-lockfile',
        'COPY --from=source /app/ ./',
      ].join('\n'),
    )
    if (input === '--public') {
      expect(image).toContain('git ls-tree -r --full-tree FETCH_HEAD')
      expect(image).toContain('sha256sum -c -')
      expect(image).toContain('node ops/pack-catalogue.mjs --files')
      expect(image).not.toContain('KH_BUNDLE_LINK')
    } else expect(image).toContain('Release download or checksum failed')
  }
})

test('deployed services require an explicit matching release', () => {
  for (const KH_STAGE of ['production', 'staging']) {
    expect(() => assertRevision({ KH_STAGE })).toThrow()
    expect(() =>
      assertRevision({ KH_STAGE, KH_EXPECTED_REVISION: rev, KH_IMAGE_REVISION: rev }),
    ).not.toThrow()
  }
})
test('image labels, embedded revision and immutable ID must all agree', async () => {
  const { verifyImage } = await import('../../ops/checks/images.mjs')
  const image = {
    Id: 'sha256:' + '5'.repeat(64),
    Config: {
      Labels: { 'org.opencontainers.image.revision': rev, 'art.moonwitch.source': digest },
      Env: ['KH_IMAGE_REVISION=' + rev],
    },
  }
  expect(verifyImage(image, rev, digest)).toBe(image.Id)
  expect(() => verifyImage(image, rev, 'sha256:' + '2'.repeat(64))).toThrow()
  expect(() =>
    verifyImage({ ...image, Config: { ...image.Config, Env: [] } }, rev, digest),
  ).toThrow()
})
