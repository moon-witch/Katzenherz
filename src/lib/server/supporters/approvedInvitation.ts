import { createHash, createHmac } from 'node:crypto'
import { z } from 'zod'
import { invitation, type Donor } from '../../direct'
import { requireEditor, limit } from '../auth/editor'
import { record, log } from './direct'
import { beginAttempt, finishAttempt, submitInvitation } from './invitations'

export const approved = z.strictObject({
  version: z.uuid(),
  proof: z.string().regex(/^[a-f0-9]{64}$/),
  confirm: z.literal('yes'),
})
export const receipt = z.strictObject({
  donor: z.uuid(),
  attempt: z.uuid(),
  outcome: z.enum(['pending', 'accepted', 'failed', 'uncertain']),
})
export type Approval = z.infer<typeof approved>
export type Delivery = (row: Donor, id: string) => Promise<{ accepted: unknown[] }>

export function invitationProof(locals: App.Locals, row: Donor) {
  if (!locals.sid || !locals.editor) throw Error('Missing editor session')
  return createHmac('sha256', locals.sid)
    .update(JSON.stringify(['invite', locals.editor, row, invitation(row.language, locals.origin)]))
    .digest('hex')
}

export async function executeInvitation(locals: App.Locals, input: Approval, deliver: Delivery) {
  const { version, proof } = approved.parse(input)
  const sql = locals.db.$client
  const fingerprint = createHash('sha256').update(proof).digest('hex')
  const claim = await sql.begin(async (tx) => {
    const actor = await requireEditor(tx, locals)
    const [locked] = await tx`select id from direct_donors where version=${version} for update`
    // A concurrent request can rotate the version while this one waits for the lock.
    const [prior] =
      await tx`select a.id attempt,a.outcome,a.donor from invitation_attempts a join audit l on l.request=a.version and l.target=a.donor::text
    where a.version=${version} and l.actor=${actor} and l.action='direct-invite' and l.summary=${fingerprint}`
    if (prior) return { prior: receipt.parse(prior) }
    if (!locked) return
    const invalid =
      await tx`select a.memorial from direct_sponsorships s join animals a on s.animal=a.id where donor=${locked.id} for share of a,s`
    const row = await record(tx, locked.id)
    if (
      !row ||
      row.version !== version ||
      !['draft', 'failed', 'sent'].includes(row.delivery) ||
      invitationProof(locals, row) !== proof
    )
      return
    if (
      invalid.some((r) => r.memorial) ||
      (await limit(tx, 'direct-mail', row.email, 3, 3600)).blocked
    )
      return
    const attempt = await beginAttempt(tx, row.id, version)
    await tx`insert into audit(actor,action,target,request,summary)values(${actor},'direct-invite',${row.id},${version},${fingerprint})`
    return { actor, row, attempt }
  })
  if (!claim) return
  if (claim.prior) return claim.prior
  const { actor, row, attempt } = claim
  const outcome = await submitInvitation(() => deliver(row, attempt))
  await sql.begin(async (tx) => {
    if (await finishAttempt(tx, row.id, version, outcome))
      await log(tx, actor, row.id, outcome === 'accepted' ? 'sent' : outcome, version)
  })
  return receipt.parse({ donor: row.id, attempt, outcome })
}
