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
