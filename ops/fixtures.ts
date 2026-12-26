import { sql } from 'drizzle-orm'
import type { drizzle } from 'drizzle-orm/postgres-js'
import {
  campaigns,
  jobs,
  animals,
  locations,
  profiles,
  user,
  staff,
} from '../src/lib/server/schema'
export async function fixtures(db: ReturnType<typeof drizzle>) {
  const key = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0')

  await db.transaction(async (tx) => {
    await tx
      .insert(campaigns)
      .values({
        slug: 'winter',
        title: 'Warme Plätze für kalte Nächte',
        purpose: 'Testaktion für wetterfeste Schlafplätze in Griechenland.',
        target: 300000,
        closes: new Date('2032-01-31T23:00:00Z'),
        open: true,
      })
      .onConflictDoNothing()
    const author = key(1)
    await tx
      .insert(user)
      .values({
        id: author,
        name: 'Test Redaktion',
        email: 'editor@example.test',
        emailVerified: true,
      })
      .onConflictDoNothing()
    await tx.insert(staff).values({ userId: author }).onConflictDoNothing()
    await tx
      .insert(locations)
      .values([
        { id: key(2), name: 'Athen' },
        { id: key(3), name: 'Patras' },
      ])
      .onConflictDoNothing()
    for (const [i, name] of ['Luna', 'Luna', null, 'Nino', 'Mara', 'Theo'].entries()) {
      const animalId = key(10 + i)
      await tx
        .insert(animals)
        .values({
          id: animalId,
          name,
          sex: i === 3 || i === 5 ? 'm' : 'w',
          birth: i === 1 ? null : '202' + i + '-04-10',
          locationId: key(2 + (i % 2)),
          needs: i === 2 ? ['colony'] : [],
          listed: i !== 5,
          available: i < 3,
          memorial: i === 4,
        })
        .onConflictDoNothing()
      if ((await tx.execute(sql`select to_regclass('animal_origin') is not null ready`))[0].ready)
        await tx.execute(
          sql`insert into animal_origin(animal,origin) values(${animalId},'fixture') on conflict do nothing`,
        )
      await tx
        .insert(profiles)
        .values({
          id: key(20 + i),
          animalId,
          author,
          story: 'Synthetisches Testprofil ' + (i + 1),
          current: i !== 5,
          publishedAt: i === 5 ? null : new Date('2026-01-01Z'),
        })
        .onConflictDoNothing()
    }
    await tx.insert(jobs).values({ operation: 'setup', kind: 'probe' }).onConflictDoNothing()
  })
}
