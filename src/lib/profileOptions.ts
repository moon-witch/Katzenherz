export type OptionField = 'location' | 'personality'
export type ProfileOptions = Record<OptionField, string[]>
export function cleanOption(text: string) {
  return text.normalize('NFC').trim().replace(/\s+/gu, ' ')
}
export function optionKey(text: string) {
  return cleanOption(text).toLocaleLowerCase('de')
}
export function findOption(options: string[], value: string) {
  const key = optionKey(value)
  return options.find((o) => optionKey(o) === key)
}
