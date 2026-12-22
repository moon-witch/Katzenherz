import { error } from '@sveltejs/kit'
import type { Section } from '../association'
export type Activity = {
  id: string
  action: string
  at: string
  revision: string | null
  title: string | null
  section: Section | null
}

// Return only editorial references. Credential, session and payment targets stay server-side.
export async function readActivity(
  locals: App.Locals,
  limit: number,
  event: string | null = null,
  before: string | null = null,
) {
  if (!locals.editor) error(403)
  return Array.from(
    await locals.db.$client<Activity[]>`
      with recent as (
        select id,action,at,actor,target from audit
        where actor=${locals.editor} and (${event}::uuid is null or id=${event})
          and (${before}::uuid is null or (at,id)<(select at,id from audit where id=${before} and actor=${locals.editor}))
        order by at desc,id desc limit ${limit}
      )
      select a.id,a.action,a.at,r.revision,coalesce(r.title,story.content->>'title',campaign.content->>'title') title,p.section
      from recent a
      left join release_history r on r.author=a.actor and r.revision::text=a.target
        and a.action in ('profile-published','profile-withdrawn','stage-catalogue','stage-example',
          'story-publish','stage-story','stage-regional','campaign-publish','memorial-publish','question-answered','update-published')
      left join page_revisions p on p.author=a.actor and p.version::text=a.target and a.action in
        ('page-propose','page-review','page-publish','page-discard','stage-page')
      left join story_revisions story on story.author=a.actor and story.version::text=a.target
        and a.action in ('story-save','story-review','story-restored')
      left join campaign_revisions campaign on campaign.author=a.actor and campaign.version::text=a.target
        and a.action in ('campaign-save','campaign-review','campaign-restored')
      order by a.at desc,a.id desc`,
  )
}
