// Wrap long words as well as sentences. Keep accent marks and emoji together.
export function rows(text: string, limit: number) {
  const result: string[] = []
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  let line = ''
  for (const word of text.trim().split(/\s+/u)) {
    if (line && line.length + word.length + 1 > limit) {
      result.push(line)
      line = ''
    }
    if (line) line += ' '
    if (word.length <= limit) line += word
    else
      for (const { segment } of segmenter.segment(word)) {
        if (line.length >= limit) {
          result.push(line)
          line = ''
        }
        line += segment
      }
  }
  if (line) result.push(line)
  return result
}

async function embed(path: string) {
  const response = await fetch(path)
  if (!response.ok) throw Error('Missing certificate asset')
  const blob = await response.blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

// A standalone SVG rendered to a canvas cannot request external images or fonts.
export async function downloadCard(svg: SVGSVGElement) {
  const copy = svg.cloneNode(true) as SVGSVGElement
  const [body, hand] = await Promise.all([embed('/fonts/Nunito.ttf'), embed('/fonts/Caveat.ttf')])
  const style = document.createElementNS(svg.namespaceURI, 'style')
  style.textContent =
    '@font-face{font-family:Nunito;src:url(' +
    body +
    ');font-weight:200 1000}@font-face{font-family:Caveat;src:url(' +
    hand +
    ');font-weight:400 700}'
  copy.prepend(style)
  await Promise.all(
    [...copy.querySelectorAll('image')].map(async (image) => {
      image.setAttribute('href', await embed(image.getAttribute('href')!))
    }),
  )
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(copy)], {
      type: 'image/svg+xml;charset=utf-8',
    }),
  )
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 1600
    canvas.height = copy.viewBox.baseVal.height * 2
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    const link = document.createElement('a')
    link.download = 'KatzenHerz.png'
    link.href = canvas.toDataURL()
    link.click()
  } finally {
    URL.revokeObjectURL(url)
  }
}
