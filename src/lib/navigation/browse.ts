import { coats } from '../coat'
export const facets = ['sex', 'age', 'need', 'location', 'color'] as const
export function searchValues(params: URLSearchParams) {
  const values: Record<string, string> = {}
  for (const key of ['q', ...facets, 'order', 'page']) {
    const v = params.get(key)?.trim()
    if (!v || v.length > 160) continue
    if ((key === 'page' && !/^[1-9]\d{0,5}$/.test(v)) || (key === 'page' && v === '1')) continue
    if (key === 'order' && !['az', 'za', 'old', 'young'].includes(v)) continue
    if (key === 'color' && !coats.some((coat) => coat === v)) continue
    values[key] = v
  }
  return values
}
export function searchSuffix(values: Record<string, string>) {
  const q = new URLSearchParams(searchValues(new URLSearchParams(values))).toString()
  return q ? '?' + q : ''
}
