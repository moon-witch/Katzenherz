import { expect, test } from 'vitest'
import { filterCats } from '../../src/lib/server/animals/filter'
test('D1 stack combines filters, stable ties and unknown ages last', () => {
  const base = { name: 'Luna', sex: 'w', needs: ['care'], location: 'Athen' }
  const cats = [null, '2021-01-02', '2021-01-02', '2010-01-01'].map((birth, i) => ({
    ...base,
    birth,
    id: String(i),
  }))
  const ids = (query: string) =>
    filterCats(cats, new URLSearchParams(query), 'de', '2027-01-01').map((c) => c.id)
  expect(ids('order=young')).toEqual(['1', '2', '3', '0'])
  expect(ids('order=old')).toEqual(['3', '1', '2', '0'])
  expect(ids('age=young&q=LUN&sex=w&need=care&location=Athen')).toEqual(['1', '2'])
  expect(ids('age=unknown&sex=m')).toEqual([])
})
