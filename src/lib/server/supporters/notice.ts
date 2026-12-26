import type { TransactionSql } from 'postgres'
export async function enqueue(
  tx: TransactionSql,
  recipient: string | null,
  purpose: string,
  target: string,
  operation: string,
) {
  const [notice] =
    await tx`insert into notices(operation,recipient,purpose,target) values(${operation},${recipient},${purpose},${target}) on conflict do nothing returning id`
  if (notice) await tx`insert into jobs(operation,kind) values(${'notice:' + notice.id},'notice')`
}
