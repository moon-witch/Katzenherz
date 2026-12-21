import { storage } from './storage'
import { passkeyPlugin } from './passkeys'
import { webConfig } from './config'
import { drizzle } from 'drizzle-orm/postgres-js'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { emailOTP } from 'better-auth/plugins'
import { sveltekitCookies } from 'better-auth/svelte-kit'
import { getRequestEvent } from '$app/server'
import { createTransport } from 'nodemailer'
import * as schema from './schema'
import { messages } from '../i18n'
export function services(env: NodeJS.ProcessEnv) {
  const config = webConfig.parse(env)
  const db = drizzle(config.DATABASE_URL, { schema })
  const auth = betterAuth({
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    baseURL: config.ORIGIN,
    secret: config.BETTER_AUTH_SECRET,
    advanced: { database: { generateId: 'uuid' } },
    plugins: [
      emailOTP({
        expiresIn: 300,
        allowedAttempts: 3,
        storeOTP: 'hashed',
        async sendVerificationOTP({ email, otp }) {
          if (config.SMTP_HOST !== '127.0.0.1' || config.SMTP_PORT !== 51025)
            throw Error('Only local mail enabled')
          const locale = getRequestEvent().locals.locale
          const subject = messages[locale].code
          await createTransport({
            host: config.SMTP_HOST,
            port: config.SMTP_PORT,
            connectionTimeout: 3000,
            socketTimeout: 5000,
          }).sendMail({
            from: 'KatzenHerz <login@example.test>',
            to: email,
            subject,
            text: subject + ' ' + otp,
          })
        },
      }),
      passkeyPlugin(db.$client, config.ORIGIN),
      sveltekitCookies(getRequestEvent),
    ],
  })
  return { auth, db, media: storage(config), origin: config.ORIGIN }
}
