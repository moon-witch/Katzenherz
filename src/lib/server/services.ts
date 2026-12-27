import { codeMinutes } from '../account/access'
import { assertRevision } from './release'
import { loginMail } from './auth/login-mail'
import { storage } from './media/storage'
import { passkeyPlugin } from './auth/passkeys'
import { webConfig } from './config'
import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { emailOTP } from 'better-auth/plugins'
import { sveltekitCookies } from 'better-auth/svelte-kit'
import { getRequestEvent } from '$app/server'
import { createTransport } from 'nodemailer'
import * as schema from './schema'
import { codeLetter } from './email/templates'
export function services(env: NodeJS.ProcessEnv) {
  assertRevision(env)
  const config = webConfig.parse(env)
  const db = drizzle(
    postgres(
      config.DATABASE_URL,
      config.KH_STAGE === 'production'
        ? { connection: { options: '-c kh.publication=production' } }
        : {},
    ),
    { schema },
  )
  const auth = betterAuth({
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    baseURL: config.ORIGIN,
    secret: config.BETTER_AUTH_SECRET,
    advanced: { database: { generateId: 'uuid' } },
    plugins: [
      emailOTP({
        expiresIn: codeMinutes * 60,
        allowedAttempts: 3,
        storeOTP: 'hashed',
        changeEmail: { enabled: true, verifyCurrentEmail: true },
        async sendVerificationOTP({ email, otp, type }) {
          const locale = getRequestEvent().locals.locale
          // Keep account existence private to the recipient of the code.
          const purpose =
            type === 'sign-in'
              ? (await db.$client`select 1 from users where email=${email} limit 1`).length
                ? 'returning'
                : 'newcomer'
              : type === 'change-email'
                ? 'next'
                : 'current'
          const { transport, from, to } = loginMail(env, email)
          try {
            await createTransport({
              ...transport,
              connectionTimeout: 5000,
              greetingTimeout: 5000,
              socketTimeout: 10000,
            }).sendMail({
              from,
              to,
              ...codeLetter(locale, otp, purpose),
            })
          } catch {
            // Provider errors can contain private envelope and account details.
            throw Error('Login email delivery failed')
          }
        },
      }),
      passkeyPlugin(db.$client, config.ORIGIN),
      sveltekitCookies(getRequestEvent),
    ],
  })
  return {
    fixtures: /\/kh_test_[a-f0-9]{32}$/.test(config.DATABASE_URL),
    auth,
    db,
    media: storage(config),
    origin: config.ORIGIN,
  }
}
