import { launchMail } from './launch-mail'
import { z } from 'zod'
import { mailpit } from '../supporters/mail'

// Keep fixtures in the private sink. Never forward a
// real user's code there if their SMTP handoff fails.
export function loginMail(env: NodeJS.ProcessEnv, email: string) {
  const live = launchMail(env, email)
  if (live) return live
  const sink = mailpit(env)
  const local = { transport: sink, from: 'KatzenHerz <login@example.test>', to: email }
  if (env.KH_STAGE !== 'staging' || env.ORIGIN !== 'https://katzenherz-staging.moonwitch.art')
    return local
  const user = env.KH_OTP_SMTP_USER
  const pass = env.KH_OTP_SMTP_PASSWORD
  if (!user && !pass) return local
  if (!pass || !user || !z.email().safeParse(user).success)
    throw Error('Incomplete staging login mail configuration')
  if (!z.email().safeParse(email).success) throw Error('Invalid login recipient')
  if (/\.test$/i.test(email)) return local
  return {
    transport: {
      host: 'smtp.strato.de',
      port: 465,
      secure: true,
      auth: { user, pass },
    },
    from: { name: 'KatzenHerz', address: user },
    to: email,
  }
}
