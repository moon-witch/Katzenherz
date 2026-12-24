import type { Locale } from '../../i18n'
type Cat = {
  name: string | null
  id: string
  sex: string
  birth: string | null
  needs: string[]
  location: string
}
export function filterCats<T extends Cat>(
  cats: T[],
  params: URLSearchParams,
  locale: Locale,
  today: string,
) {
  const get = (key: string) => params.get(key)?.trim() ?? ''
  const order = get('order')
  const match = (key: string, value: string) => !get(key) || get(key) === value
  return cats
    .filter((c) => {
      const age = c.birth
        ? Number(today.slice(0, 4)) -
          Number(c.birth.slice(0, 4)) -
          Number(today.slice(5) < c.birth.slice(5))
        : null
      return (
        (c.name ?? '').toLocaleLowerCase(locale).includes(get('q').toLocaleLowerCase(locale)) &&
        match('sex', c.sex) &&
        match('location', c.location) &&
        (!get('need') || c.needs.includes(get('need'))) &&
        match('age', age === null ? 'unknown' : age <= 5 ? 'young' : age < 10 ? 'adult' : 'senior')
      )
    })
    .sort((a, b) => {
      const byAge = order === 'young' || order === 'old'
      const left = byAge ? a.birth : a.name,
        right = byAge ? b.birth : b.name
      if (left === null || right === null)
        return Number(left === null) - Number(right === null) || a.id.localeCompare(b.id)
      return (
        left.localeCompare(right, locale) * (order === 'young' || order === 'za' ? -1 : 1) ||
        a.id.localeCompare(b.id)
      )
    })
}
