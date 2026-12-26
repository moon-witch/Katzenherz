import { test, expect } from 'vitest'
import { missingEncoders } from '../../worker/codecs'
test('video requires a still WebP encoder while only test fixtures need H.264', () => {
  const partial =
    ' V....D libwebp_anim libwebp WebP image\n V....D libvpx-vp9 VP9\n A....D libopus Opus'
  expect(missingEncoders(partial)).toEqual(['libwebp'])
  const worker = partial + '\n V....D libwebp WebP'
  expect(missingEncoders(worker)).toEqual([])
  expect(missingEncoders(worker, true)).toEqual(['libx264'])
})
