import { z } from 'zod'

// Explicit live binding shared by invitations and their sign-in codes.
// Test fixtures and staging never use production credentials.
export function launchMail(env: NodeJS.ProcessEnv, email: string) {
  if (
    env.KH_STAGE !== 'production' ||
    !['https://katzenherz.ch', 'https://www.katzenherz.ch'].includes(env.ORIGIN ?? '')
  )
    return
  if (env.KH_MAIL_APPROVED !== 'yes') throw Error('Live delivery not configured')
  const { KH_MAIL_HOST: host, KH_MAIL_USER: user, KH_MAIL_PASSWORD: pass, KH_MAIL_FROM: from } = env
  if (
    !host ||
    !user ||
    !pass ||
    !z.email().safeParse(from).success ||
    !z.email().safeParse(email).success ||
    /\.test$/i.test(email) ||
    /\.test$/i.test(from ?? '')
  )
    throw Error('Live mail configuration unavailable')
  return {
    transport: { host, port: 465, secure: true, auth: { user, pass } },
    from: from!,
    to: email,
  }
}
