import { expect, test } from 'vitest'
import { captions } from '../../src/lib/account/captions'
test('S1 timed captions stay plain text and end at the playback duration', () => {
  expect(captions('00:00 <b>A & B</b>\r\n00:03 Still', 4050)).toBe(
    'WEBVTT\n\n00:00:00.000 --> 00:00:03.000\n&lt;b&gt;A &amp; B&lt;/b&gt;\n\n00:00:03.000 --> 00:00:04.050\nStill\n',
  )
  for (const text of [
    '',
    '00:01 Start',
    '00:00 Start\n00:02 End',
    '00:00 Start\n00:00 Repeat',
    '00:00 Start\n\nNOTE',
  ])
    expect(captions(text, 2000)).toBeNull()
})
