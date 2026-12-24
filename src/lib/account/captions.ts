// Each line starts a new cue. The final cue ends with the clip.
export function captions(text: string, duration: number) {
  const cues: { start: number; text: string }[] = []
  let last = -1
  for (const line of text.trim().split(/\r?\n/)) {
    const match = /^(00:[0-5]\d) (.+)$/.exec(line)
    if (!match || !match[2].trim()) return null
    const start = Number(match[1].slice(3)) * 1000
    if (start <= last || start >= duration || (last < 0 && start !== 0)) return null
    cues.push({ start, text: match[2].trim() })
    last = start
  }
  const stamp = (ms: number) => new Date(ms).toISOString().slice(11, 23)
  return (
    'WEBVTT\n\n' +
    cues
      .map(
        (cue, i) =>
          stamp(cue.start) +
          ' --> ' +
          stamp(cues[i + 1]?.start ?? duration) +
          '\n' +
          cue.text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') +
          '\n',
      )
      .join('\n')
  )
}
