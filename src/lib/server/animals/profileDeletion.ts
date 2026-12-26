import type { Sql, TransactionSql } from 'postgres'
import { requireEditor } from '../auth/editor'

// All mandates, gifts and ledger entries are rooted in payment_orders.
// Never filter by payment status, current access or expiry.
export async function deletionBlock(sql: Sql | TransactionSql, id: string, actor: string) {
  const [row] = await sql<{ reason: string | null }[]>`select case
    when exists(select from direct_sponsorships where animal=${id}) then 'Zu dieser Katze gibt es eine erfasste Patenschaft.'
    when exists(select from payment_orders where animal=${id}) then 'Zu dieser Katze gibt es eine Patenschaft oder einen Zahlungsvorgang. Auch frühere und offene Vorgänge bleiben geschützt.'
    when exists(select from questions where animal=${id}) or exists(select from supporter_updates where animal=${id}) then 'Zu dieser Katze gibt es geschützte Nachrichten oder Paten-Updates.'
    when exists(select from profile_drafts where animal=${id} and author<>${actor}) then 'Eine andere Person bearbeitet dieses Profil gerade.'
    end reason`
  return row.reason
}

export async function eraseProfile(
  locals: App.Locals,
  id: string,
  revision: string,
  draft: string | null,
) {
  return locals.db.$client.begin(async (tx) => {
    const actor = await requireEditor(tx, locals)
    await tx`select pg_advisory_xact_lock(hashtextextended(${id},0))`
    const [pending] = await tx`select version from profile_drafts where animal=${id} for update`
    // The FK on payment_orders takes a conflicting key-share lock. A new
    // checkout either commits before this check or can no longer reference id.
    const [live] =
      await tx`select p.id from animals a join profiles p on p."animalId"=a.id and p.current where a.id=${id} and not a.memorial for update of a,p`
    if (live?.id !== revision || (pending?.version ?? null) !== draft)
      return 'Das Profil hat sich geändert. Bitte öffne die Löschprüfung erneut.'
    const blocked = await deletionBlock(tx, id, actor)
    if (blocked) return blocked
    const [audit] =
      await tx`insert into audit(actor,action,target,request)values(${actor},'profile-deleted',${id},${locals.requestId}) returning id`
    await tx`select set_config('kh.erasure_audit',${audit.id},true)`
    await tx`delete from favourites where "animalId"=${id}`
    await tx`delete from instagram_aliases where animal=${id}`
    await tx`delete from instagram_targets where animal=${id}`
    await tx`delete from profile_drafts where animal=${id} and author=${actor}`
    await tx`delete from animals where id=${id}`
    return null
  })
}
