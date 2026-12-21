import { createHash } from 'node:crypto'
import { createTransport } from 'nodemailer'
import { env } from '$env/dynamic/private'
import { fail } from '@sveltejs/kit'
import { z } from 'zod'
import { limit } from '$lib/server/editor'
import { association } from '$lib/association'
import type { Actions } from './$types'
const contact = z.object({
  name: z.string().min(1).max(100),
  email: z.email().max(254),
  topic: z.enum(['3', '4', '5']),
  message: z.string().min(1).max(2000),
})
export const actions = {
  default: async ({ locals, request, getClientAddress }) => {
    const sql = locals.db.$client
    const form = await request.formData()
    const field = (key: string) => String(form.get(key) ?? '').trim()
    const values = {
      name: field('name').slice(0, 101),
      email: field('email').slice(0, 255),
      topic: field('topic').slice(0, 2),
      message: field('message').slice(0, 2001),
    }
    const invalid = { state: 'invalid', values, token: '' }
    if ((await limit(sql, 'contact', getClientAddress(), 40, 600)).blocked)
      return fail(429, invalid)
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
    if (
      env.SMTP_HOST !== '127.0.0.1' ||
      env.SMTP_PORT !== '51025' ||
      !['localhost', '127.0.0.1'].includes(new URL(locals.origin).hostname)
    )
      return fail(503, { ...invalid, state: 'failed' })
    try {
      await createTransport({
        host: '127.0.0.1',
        port: 51025,
        connectionTimeout: 3000,
        socketTimeout: 5000,
      }).sendMail({
        from: 'KatzenHerz <site@example.test>',
        to: 'contact@example.test',
        subject: association[locals.locale].form[Number(values.topic)],
        text: [values.name, values.email, '', values.message].join('\n'),
      })
    } catch {
      return fail(503, { ...invalid, state: 'failed' })
    }
    return { state: 'sent', values: null, token: '' }
  },
} satisfies Actions
