import { createHash, randomUUID } from 'node:crypto'
import type { Cookies } from '@sveltejs/kit'
import type { Sql, TransactionSql } from 'postgres'
import { z } from 'zod'

type Contact = { owner: string; topic: number; body: string; locale: string }
const cookie = 'kh-contact-proof'
const digest = (token: string) => createHash('sha256').update(token).digest('hex')

async function openThread(tx: TransactionSql, c: Contact, year: number | null = null) {
  const thread = randomUUID()
  await tx`insert into questions(id,asker,"contactTopic",locale,"certificateYear") values(${thread},${c.owner},${c.topic},${c.locale},${year})`
  await tx`insert into question_messages(id,question,author,answer,body) values(${thread},${thread},${c.owner},false,${c.body})`
  return thread
}

// A typed email is not proof of ownership. Guests prove both the browser and
// the account before a message can appear in either private inbox.
export async function receiveContact(
  sql: Sql,
  cookies: Cookies,
  member: string | null,
  values: { email: string; topic: string; message: string; certificateYear?: number | null },
  locale: string,
  notify: (thread: string | null) => Promise<void>,
) {
  const token = z.uuid().safeParse(cookies.get(cookie)).data ?? randomUUID()
  const thread = await sql.begin(async (tx) => {
    const [user] =
      await tx`select id from users where email=${values.email.toLowerCase()} and "emailVerified" and not exists(select from staff where "userId"=users.id) for share`
    let linked: string | null = null
    if (user) {
      const contact = { owner: user.id, locale, topic: Number(values.topic), body: values.message }
      if (member === user.id) {
        if (values.certificateYear && contact.topic === 5) {
          // Serialise simultaneous requests, including submissions from two tabs.
          await tx`select pg_advisory_xact_lock(hashtext(${member}),${values.certificateYear}::int)`
          const [open] =
            await tx`select q.id,m.body,m.answer from questions q join question_messages m on m.id=q.version where q.asker=${member} and q."certificateYear"=${values.certificateYear} and q.closed is null order by q.updated desc limit 1 for update of q`
          if (open) {
            if (!open.answer && open.body === values.message) return open.id as string
            await tx`insert into question_messages(id,question,author,answer,body) values(${randomUUID()},${open.id},${member},false,${values.message})`
            linked = open.id
          }
        }
        linked ??= await openThread(tx, contact, values.certificateYear)
      } else if (!member)
        await tx`insert into pending_contacts ${tx({ ...contact, proof: digest(token), expires: new Date(Date.now() + 3600000).toISOString() })}`
    }
    await notify(linked)
    return linked
  })
  if (!member)
    cookies.set(cookie, token, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 3600 })
  return thread
}

export async function claimContacts(sql: Sql, cookies: Cookies, owner: string) {
  const token = z.uuid().safeParse(cookies.get(cookie)).data
  if (!token) return
  await sql.begin(async (tx) => {
    const contacts = await tx<
      Contact[]
    >`delete from pending_contacts where proof=${digest(token)} and owner=${owner} and expires>now() returning owner,topic,body,locale`
    for (const c of contacts) await openThread(tx, c)
  })
  cookies.delete(cookie, { path: '/' })
}
