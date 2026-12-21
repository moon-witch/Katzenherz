export function match(value: string): value is 'peristeri' | 'chania' {
  return value === 'peristeri' || value === 'chania'
}
