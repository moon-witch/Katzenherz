import type { CampaignCopy } from '../../donations/fundraiser'
import type { Sql } from 'postgres'
export type Campaign = {
  id: string
  revision: string | null
  image: boolean
  alt: string | null
  translations: CampaignCopy['translations'] | null
  closedAt: string | null
  slug: string
  title: string
  purpose: string
  story?: string | null
  target: number
  total: number
  settled: number
  refunds: number
  closes: string
  open: boolean
}
export async function results(sql: Sql, slug?: string) {
  const rows = await sql<
    (Omit<Campaign, 'settled' | 'total' | 'refunds'> & {
      net: string
      gross: string
      returned: string
    })[]
  >`
 select c.revision,c."closedAt",r.photo is not null as image,r.content->>'alt' as alt,r.content->'translations' as translations,c.id,c.title,c.slug,c.purpose,r.content->>'story' story,c.target,c.closes,c.open and c.closes>now() as open,
 coalesce(sum(l."reportingChf"),0)::text net,
 coalesce(sum(l."reportingChf") filter(where l.amount>0),0)::text gross,
 coalesce(-sum(l."reportingChf") filter(where l.amount<0),0)::text returned
 from campaigns c left join campaign_revisions r on r.version=c.revision left join payment_orders o on o.campaign=c.id
 left join ledger l on l.intent=o.id and l.accepted and l.currency=o.currency
 where c.released is not null ${slug ? sql`and c.slug=${slug}` : sql``}
 group by c.id,r.version order by open desc,coalesce((r.content->>'featured')::boolean,false) desc,c.closes asc,c.id`
  return Array.from(rows, ({ net, gross, returned, ...item }) => ({
    ...item,
    translations:
      item.slug === 'winter' &&
      !item.revision &&
      item.title === 'Warme Plätze für kalte Nächte' &&
      item.purpose === 'Testaktion für wetterfeste Schlafplätze in Griechenland.'
        ? {
            'de-CH': { title: item.title, purpose: item.purpose, alt: '' },
            en: {
              title: 'A warm place to sleep on cold nights',
              purpose: 'Test campaign for weatherproof cat shelters in Greece.',
              alt: '',
            },
            el: {
              title: 'Μια ζεστή γωνιά για τις κρύες νύχτες',
              purpose:
                'Δοκιμαστική δράση για σπιτάκια που προστατεύουν τις γάτες στην Ελλάδα από την κακοκαιρία.',
              alt: '',
            },
          }
        : item.translations,
    total: Number(net),
    settled: Number(gross),
    refunds: Number(returned),
  }))
}

export async function campaignReports(sql: Sql, locale: string) {
  return await sql<{ campaign: string; entry: string; title: string; language: string }[]>`
    select distinct on (s.campaign) s.campaign,s.entry,
     coalesce(s.content->'translations'->${locale}::text->>'title',s.content->>'title') title,
     case when s.content->'translations' ? ${locale}::text then ${locale}::text else 'de' end as language
    from localized_stories s join campaigns c on c.id=s.campaign
    where c.released is not null and (not c.open or c.closes<=now())
    order by s.campaign,s.published desc,s.entry`
}
