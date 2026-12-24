import nspell from 'nspell'
import type { Locale } from '../i18n'
const dictionaries = {
  de: () => import('dictionary-de'),
  'de-CH': () => import('dictionary-de-ch'),
  en: () => import('dictionary-en'),
  el: () => import('dictionary-el'),
}
let cached: { lang: Locale; ready: Promise<ReturnType<typeof nspell>> } | undefined
// Only keep one expanded dictionary in memory. Never cache editorial text.
export async function spelling(lang: Locale, words: string[]) {
  if (cached?.lang !== lang) {
    cached = {
      lang,
      ready: dictionaries[lang]().then(({ default: d }) =>
        nspell(Buffer.from(d.aff), Buffer.from(d.dic)),
      ),
    }
  }
  const dict = await cached.ready
  const fixes: { word: string; replacement: string }[] = []
  const letters =
    lang === 'el' ? 'αβγδεζηθικλμνξοπρσςτυφχψωάέήίόύώ' : 'abcdefghijklmnopqrstuvwxyzäöüß'
  // Bound work for unknown names and compounds. Prefer a single adjacent transposition.
  function correction(w: string) {
    const upper = w[0].toUpperCase() + w.slice(1)
    if (w !== upper && dict.correct(upper)) return upper
    for (let i = 0; i < w.length - 1; i++) {
      const swap = w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2)
      if (dict.correct(swap)) return swap
    }
    const matches = new Set<string>()
    for (let i = 0; i <= w.length; i++) {
      const left = w.slice(0, i),
        right = w.slice(i)
      if (right && dict.correct(left + right.slice(1))) matches.add(left + right.slice(1))
      for (const c of letters) {
        if (dict.correct(left + c + right)) matches.add(left + c + right)
        if (right && dict.correct(left + c + right.slice(1))) matches.add(left + c + right.slice(1))
        if (matches.size > 1) return
      }
    }
    return [...matches][0]
  }
  let unknown = 0
  for (const word of new Set(words)) {
    if (dict.correct(word) || /^(Chania|Peristeri|KatzenHerz|TWINT|PayPal)$/i.test(word)) continue
    if (++unknown > 80) break
    const replacement = correction(word)
    if (replacement) fixes.push({ word, replacement })
    if (fixes.length === 10) break
    await new Promise((resolve) => setImmediate(resolve))
  }
  return fixes
}
