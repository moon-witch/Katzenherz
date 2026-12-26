import type { TransactionSql } from 'postgres'

// Claim and audit in the editor's transaction, before contacting the mail server.
export async function beginAttempt(tx: TransactionSql, donor: string, version: string) {
  const [attempt] =
    await tx`insert into invitation_attempts(donor,version) values(${donor},${version}) returning id`
  await tx`update direct_donors set delivery='sending',"updatedAt"=now(),sent=null where id=${donor}`
  return attempt.id as string
}

export async function submitInvitation(send: () => Promise<{ accepted: unknown[] }>) {
  try {
    return (await send()).accepted.length === 1 ? 'accepted' : 'failed'
  } catch (error) {
    if (error instanceof Error && 'responseCode' in error && Number(error.responseCode) >= 500)
      return 'failed'
    return 'uncertain'
  }
}
export async function finishAttempt(
  tx: TransactionSql,
  donor: string,
  version: string,
  outcome: 'accepted' | 'failed' | 'uncertain',
) {
  // Withdrawal can win during SMTP. Preserve evidence without restoring access.
  const [current] =
    await tx`select version from direct_donors where id=${donor} and delivery='sending' for update`
  const [attempt] =
    await tx`update invitation_attempts set outcome=${outcome},finished=now() where version=${version} and outcome='pending' returning id`
  if (!attempt || current?.version !== version) return false
  if (outcome !== 'uncertain')
    await tx`update direct_donors set delivery=${outcome === 'accepted' ? 'sent' : 'failed'},sent=case when ${outcome === 'accepted'} then now() end,version=gen_random_uuid(),"updatedAt"=now() where id=${donor}`
  return true
}

export async function confirmAttempt(tx: TransactionSql, donor: string, version: string) {
  // Use the original handoff date so reviewing a message never renews its validity.
  const [confirmed] =
    await tx`update direct_donors d set delivery='sent',sent=a.started,version=gen_random_uuid(),"updatedAt"=now()
 from invitation_attempts a where d.id=${donor} and d.version=${version} and d.delivery='sending' and a.donor=d.id and a.version=d.version
 and (a.outcome='uncertain' or (a.outcome='pending' and a.started<=now()-interval '2 minutes')) returning d.id`
  if (confirmed)
    await tx`update invitation_attempts set outcome='uncertain',finished=now() where version=${version} and outcome='pending'`
  return !!confirmed
}
