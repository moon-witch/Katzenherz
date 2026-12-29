import type { Sql } from 'postgres'
export function assertRevision(env: NodeJS.ProcessEnv) {
  if (env.KH_STAGE && !/^[0-9a-f]{40}$/.test(env.KH_EXPECTED_REVISION ?? ''))
    throw Error('Missing release revision')
  if (env.KH_EXPECTED_REVISION && env.KH_EXPECTED_REVISION !== env.KH_IMAGE_REVISION)
    throw Error('Image revision does not match the requested release')
}
export async function assertSchema(sql: Sql) {
  await sql`select contact."certificateYear",contact."contactTopic",a.summary, m."nextAmount", o.status, payments.currency,ecb.rate,journal."reportingChf",payments."receiptEmail", q.person, n.pending, d.switched,x.cleanup
 from audit a cross join reply_notes cross join update_feedback cross join update_reminders cross join questions contact cross join pending_contacts cross join editorial_suggestions cross join mandates m cross join payment_bindings cross join payment_orders payments cross join open_sponsorships o
 cross join qualified_sponsors q cross join sponsor_names n cross join direct_sponsorships d cross join sponsorship_records cross join contribution_terms cross join payment_summary cross join overdue_notices cross join recognition_versions cross join direct_outreach cross join invitation_attempts cross join current_transfers cross join annual_evidence cross join annual_statements cross join publication_manifest cross join story_origin cross join clip_staging cross join editor_transfers x cross join instagram_staging cross join settlement_changes cross join settlement_verification cross join localized_stories cross join curated_cards cross join ecb_rates ecb cross join ledger journal limit 0`
}
