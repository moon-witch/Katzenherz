import { error } from '@sveltejs/kit'
import { completedActions, historyActions } from '../../editorial/activity'
import type { Section } from '../../association'
export type Activity = {
  id: string
  action: string
  at: string
  revision: string | null
  title: string | null
  section: Section | null
  editor: string
  details: { label: string; value: string }[]
  published: string | null
}

// Return only editorial references. Credential, session and payment targets stay server-side.
export async function readActivity(
  locals: App.Locals,
  limit: number,
  options: { completedOnly?: boolean; event?: string | null; before?: string | null } = {},
) {
  if (!locals.editor) error(403)
  const { event = null, before = null, completedOnly = false } = options
  const actions = completedOnly ? completedActions : historyActions
  return Array.from(
    await locals.db.$client<(Omit<Activity, 'details'> & { details: (string | null)[] })[]>`
      with recent as (
        select id,action,at,actor,target,summary from audit
        where actor=${locals.editor} and action=any(${actions}::text[]) and (${event}::uuid is null or id=${event})
          and (${before}::uuid is null or (at,id)<(select at,id from audit where id=${before} and actor=${locals.editor}))
        order by at desc,id desc limit ${limit}
      )
      select a.id,a.action,a.at,r.revision,u.name editor,
      coalesce(r.title,story.content->>'title',campaign.content->>'title',c.title,
       case when o.id is not null then coalesce(cause.title,cat.name,'Beitrag')||' · '||upper(o.method)||' · Startbetrag '||o.currency||' '||round(o.rappen/100.0,2) end,
       case when w.kind='update' then 'Paten-Update · '||coalesce(cat.name,'Mitfutter-Katze')||' · '||l.name end,
       case when opt.id is not null then (case opt.field when 'location' then 'Standort' else 'Persönlichkeit' end)||' · '||opt.prior||' → '||coalesce(opt.replacement,'Stillgelegt') end,
       option.value,
       case when cat.id is not null then coalesce(cat.name,'Mitfutter-Katze')||' · '||l.name end,
       case when h.id is not null then 'Startseite · '||(select count(*) from jsonb_each_text(h.selection) where value is not null)||' ausgewählte Beiträge' end,
       d.content->>'name',case when a.action in ('kai-archive','kai-reuse','kai-withdraw') then a.summary end) title,p.section,
       coalesce(story.published,post.published,p.published,campaign.published) published,
       case when ${event}::uuid is null then array[]::text[] else array[
        case when w.kind='story' then 'Blogeintrag · Öffentlich' when w.kind='update' then case when post.recipient is null then 'Private Timeline · Alle Paten' else 'Private Timeline · Persönliche Nachricht' end end,
        case when w.reason is not null then w.reason end,
        case when w.kind is not null then a.summary end,
        case when ex.source is not null then ex.reason end,
        case when w.kind='update' then coalesce(jsonb_array_length(post.review->'snapshot'->'readers'),0)::text end,
        case when opt.id is not null then jsonb_array_length(opt.affected)||' betroffene Fassungen' end,
        case when option.id is not null then case option.field when 'location' then 'Standort' else 'Persönlichkeit' end end,
        case when p.section is not null then p.language end,
        case when h.id is not null then (select string_agg(coalesce(s.content->>'title',k.title,an.name), ' · ' order by x.key) from jsonb_each_text(h.selection) x left join story_revisions s on s.version::text=x.value left join campaigns k on k.id::text=x.value left join profiles pr on pr.id::text=x.value left join animals an on an.id=pr."animalId") end,
        case when a.action in ('story-save','story-review','story-restored','story-publish','kai-withdraw','campaign-save','campaign-review','campaign-restored') and r.revision is null then coalesce(story.content->>'story',campaign.content->>'purpose') end
       ] end details
      from recent a join users u on u.id=a.actor
      left join kai_withdrawals w on a.action='kai-withdraw' and w.actor=a.actor and w.version::text=a.target
      left join supporter_updates post on post.author=a.actor and ((w.kind='update' and post.version=w.version) or (a.action in ('offline-draft','instagram-draft') and post.id::text=a.target))
      left join kai_options opt on a.action='kai-maintain' and opt.actor=a.actor and opt.id::text=a.target
      left join profile_options option on a.action='profile-option-added' and option.id::text=a.target
      left join kai_compositions h on a.action in ('kai-compose','kai-releaseHome') and h.id::text=a.target
      left join campaigns c on a.action='campaign-close' and c.id::text=a.target
      left join profile_drafts d on a.action in ('profile-draft','profile-restored','kai-adjust') and d.version::text=a.target and d.author=a.actor
      left join questions q on a.action='question-closed' and q.id::text=a.target
      left join memorials m on a.action in ('memorial-save','memorial-review') and m.version::text=a.target
      left join followups f on a.action='followup-completed' and f.actor=a.actor and f.id::text=a.target
      left join kai_exceptions ex on a.action in ('kai-handoff','kai-settle') and ex.source::text=a.target
      left join payment_orders o on o.id=ex.intent or (a.action in ('retry-stop','retry-cancellation','payment-recheck','mandate-revoke','mandate-cancel') and o.id::text=a.target)
      left join campaigns cause on cause.id=o.campaign
      left join animals cat on cat.id=coalesce(post.animal,m.animal,q.animal,f.animal,o.animal) or (a.action in ('private-stop','source-draft') and cat.id::text=a.target)
      left join locations l on l.id=cat."locationId"
      left join release_history r on r.author=a.actor and r.revision::text=a.target
        and a.action in ('profile-published','profile-withdrawn','stage-catalogue','stage-example',
          'story-publish','stage-story','stage-regional','campaign-publish','memorial-publish','question-answered','update-published')
      left join page_revisions p on (a.action='kai-recover' and p.version::text=split_part(a.target,' → ',1)) or p.author=a.actor and p.version::text=a.target and a.action in
        ('page-propose','page-review','page-publish','page-discard','stage-page')
      left join story_revisions story on story.author=a.actor and story.version::text=a.target
        and a.action in ('story-save','story-review','story-restored','story-publish','kai-withdraw','kai-archive','stage-story','stage-regional')
      left join campaign_revisions campaign on campaign.author=a.actor and campaign.version::text=a.target
        and a.action in ('campaign-save','campaign-review','campaign-restored','kai-archive')
      order by a.at desc,a.id desc`,
  ).map((row) => ({
    ...row,
    details: row.details.flatMap((value, i) =>
      value
        ? [
            {
              label: [
                'Veröffentlichung',
                'Interner Grund',
                'Ergebnis',
                'Grund',
                'Leseberechtigte bei Freigabe',
                'Auswirkung',
                'Profiloption',
                'Sprache',
                'Startseitenauswahl',
                'Inhalt',
              ][i],
              value,
            },
          ]
        : [],
    ),
  }))
}
