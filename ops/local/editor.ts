import postgres from 'postgres'
import { local } from './config'
import { permit } from '../../src/lib/server/auth/editor'
import { z } from 'zod'
const sql = postgres(local.DATABASE_URL)
try {
  const [action, value] = process.argv.slice(2)
  await sql.begin(async (tx) => {
    const [staff] =
      await tx`select u.id from users u join staff g on g."userId"=u.id where u.email='editor@example.test' and u."emailVerified" and g.active for update`
    if (!staff) throw Error('Seed the synthetic editor first')
    if (action === 'enrol') await permit(tx, z.uuid().parse(value), staff.id, null)
    else if (action === 'revoke-sessions' || action === 'suspend') {
      if (action === 'suspend') await tx`update staff set active=false where "userId"=${staff.id}`
      else await tx`delete from sessions where "userId"=${staff.id}`
      await tx`insert into audit(actor,action,target,request) values(${staff.id},${action},${staff.id},gen_random_uuid())`
    } else if (action === 'revoke' && value) {
      const [key] =
        await tx`update passkeys set revoked=now() where id=${value} and "userId"=${staff.id} and revoked is null returning id`
      if (!key) throw Error('Unknown key')
      await tx`delete from sessions where "userId"=${staff.id}`
      await tx`insert into audit(actor,action,target,request) values(${staff.id},'key-revoked',${value},gen_random_uuid())`
    } else if (action === 'list')
      console.table(await tx`select id,created,revoked from passkeys where "userId"=${staff.id}`)
    else
      throw Error('Expected enrol <session>, list, revoke <credential>, revoke-sessions or suspend')
  })
} finally {
  await sql.end()
}
