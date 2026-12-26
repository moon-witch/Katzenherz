import { execFileSync } from 'node:child_process'
export function missingEncoders(output: string, fixtures = false) {
  const encoders = new Set(output.split('\n').map((line) => line.trim().split(/\s+/)[1]))
  const required = ['libwebp', 'libvpx-vp9', 'libopus']
  if (fixtures) required.push('libx264')
  return required.filter((codec) => !encoders.has(codec))
}
export function checkVideo(fixtures = false) {
  const output = execFileSync('ffmpeg', ['-hide_banner', '-encoders'], {
    encoding: 'utf8',
    timeout: 5000,
  })
  const missing = missingEncoders(output, fixtures)
  if (missing.length) throw Error('Missing FFmpeg encoders ' + missing.join(', '))
}
