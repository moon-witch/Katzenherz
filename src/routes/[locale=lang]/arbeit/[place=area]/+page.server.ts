import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, params }) => {
  const place = params.place
  const city = place === 'chania' ? 'Chania' : 'Peristeri'
  const alias = place === 'chania' ? 'Chania auf Kreta' : 'Peristeri bei Athen'
  const [location] = await locals.db.$client<{ name: string }[]>`
    select l.name from locations l join animals a on a."locationId"=l.id
    join profiles p on p."animalId"=a.id and p.current and p."publishedAt" is not null
    where l.name in (${city},${alias}) and a.listed and not a.memorial and public_animal('profile',a.id,p.id,${locals.fixtures})
    group by l.name order by count(*) desc,l.name limit 1`
  return { place, city, location: location?.name ?? city }
}
