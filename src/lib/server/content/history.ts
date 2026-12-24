import { requireEditor } from '../auth/editor'
import { Conflict } from '../animals/publication'

// Use the same entry locks as changeStory and changeCampaign. Never copy a
// prior review, delivery or campaign financial state into a restored draft.
export async function restoreContent(
  locals: App.Locals,
  kind: 'story' | 'campaign',
  entity: string,
  base: string,
  revision: string,
) {
  if (base === revision) throw new Conflict()
  await locals.db.$client.begin(async (tx) => {
    const actor = await requireEditor(tx, locals)
    await tx`select pg_advisory_xact_lock(hashtextextended(${entity},${kind === 'story' ? 6 : 7}))`
    if (kind === 'campaign') await tx`select from campaigns where id=${entity} for update`
    const [available] =
      await tx`select from release_history where kind=${kind} and revision=${revision}
    and entity=${entity} and base=${base} and author=${actor} and not busy and not blocked`
    if (!available) throw new Conflict()
    const [draft] =
      kind === 'story'
        ? await tx`insert into story_revisions(entry,previous,author,content,photo,checksum,campaign,"restoredFrom",created)
     select entry,${base},${actor},content,photo,checksum,campaign,version,clock_timestamp()
     from story_revisions where version=${revision} and published is not null returning version`
        : await tx`insert into campaign_revisions(campaign,previous,author,content,photo,checksum,target,closes,"restoredFrom")
     select c.id,${base},${actor},r.content,r.photo,r.checksum,c.target,c.closes,r.version
     from campaign_revisions r join campaigns c on c.id=r.campaign
     where r.version=${revision} and r.published is not null and c.open and c.closes>clock_timestamp() returning version`
    if (!draft) throw new Conflict()
    await tx`insert into audit(actor,action,target,request)values(${actor},${kind + '-restored'},${draft.version},${locals.requestId})`
  })
}
