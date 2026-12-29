import { receiveContact } from '$lib/server/supporters/contact'
import { letter } from '$lib/server/email/layout'
import { contactMail } from '$lib/server/supporters/mail'
import { createHash } from 'node:crypto'
import { createTransport } from 'nodemailer'
import { env } from '$env/dynamic/private'
import { fail } from '@sveltejs/kit'
import { z } from 'zod'
import { limit } from '$lib/server/auth/editor'
import { association } from '$lib/association'
import type { Actions, PageServerLoad } from './$types'
const contact = z.object({
  name: z.string().min(1).max(100),
  email: z.email().max(254),
  topic: z.enum(['3', '4', '5']),
  message: z.string().min(1).max(2000),
})
export const load: PageServerLoad = async ({ locals }) => {
  const [person] = locals.member
    ? await locals.db.$client<
        { email: string; name: string }[]
      >`select email,name from users where id=${locals.member}`
    : []
  return { testInbox: env.KH_STAGE !== 'production', person: person ?? null }
}
export const actions = {
  default: async ({ locals, request, cookies, getClientAddress }) => {
    const sql = locals.db.$client
    const form = await request.formData()
    const field = (key: string) => String(form.get(key) ?? '').trim()
    const requestedYear = field('certificateYear')
    const values = {
      certificateYear: requestedYear ? Number(requestedYear) : null,
      name: field('name').slice(0, 101),
      email: field('email').slice(0, 255),
      topic: field('topic').slice(0, 2),
      message: field('message').slice(0, 2001),
    }
    const invalid = { state: 'invalid', values, token: '' }
    if ((await limit(sql, 'contact', getClientAddress(), 40, 600)).blocked)
      return fail(429, invalid)
    if (
      requestedYear &&
      (!locals.member ||
        values.topic !== '5' ||
        !/^\d{4}$/.test(requestedYear) ||
        Number(requestedYear) < 1900 ||
        Number(requestedYear) >
          Number(
            new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Europe/Zurich' }).format(
              new Date(),
            ),
          ))
    )
      return fail(400, invalid)
    if (field('step') === 'edit') return { ...invalid, state: 'edit' }
    if (!contact.safeParse(values).success) return fail(400, invalid)
    const preview = field('step') === 'preview'
    const token = preview ? crypto.randomUUID() : field('token')
    if (!z.uuid().safeParse(token).success) return fail(400, invalid)
    // Only a short-lived proof is stored. The form carries the text back for confirmation.
    const key =
      'contact-review:' +
      createHash('sha256')
        .update(JSON.stringify([locals.locale, token, values]))
        .digest('hex')
    if (preview) {
      await sql`insert into throttle values(${key},1,now()+interval '10 minutes')`
      return { state: 'preview', values, token }
    }
    if (field('step') !== 'send') return fail(400, invalid)
    const [proof] = await sql`delete from throttle where key=${key} and expires>now() returning key`
    if (!proof) return fail(409, invalid)
    try {
      const binding = contactMail({ ...env, ORIGIN: locals.origin })
      const thread = await receiveContact(
        sql,
        cookies,
        locals.member ?? null,
        values,
        locals.locale,
        async (thread) => {
          const sent = await createTransport({
            ...binding.transport,
            connectionTimeout: 3000,
            socketTimeout: 5000,
          }).sendMail({
            from: binding.from,
            to: binding.to,
            replyTo: values.email,
            ...letter({
              locale: 'de-CH',
              subject: values.certificateYear
                ? 'Spendenbescheinigung ' + values.certificateYear
                : association[locals.locale].form[Number(values.topic)],
              intro: 'Neue Nachricht über das Kontaktformular von KatzenHerz.',
              facts: [
                ['Name', values.name],
                ['E-Mail', values.email],
                ['Sprache der Seite', locals.locale],
              ],
              message: values.message,
              ...(thread
                ? {
                    action: {
                      label: 'Im Posteingang antworten',
                      url: locals.origin + '/de/admin/posteingang/' + thread,
                    },
                  }
                : {}),
              note: thread
                ? 'Bitte im Posteingang antworten, damit die Antwort im Mitgliederbereich erscheint.'
                : 'Die Adresse stammt aus dem Formular. Prüfe sie vor dem Antworten.',
            }),
          })
          if (sent.accepted.length !== 1) throw Error('Contact not accepted')
        },
      )
      return { state: 'sent', thread, values: null, token: '' }
    } catch {
      return fail(503, { ...invalid, state: 'failed' })
    }
  },
} satisfies Actions
