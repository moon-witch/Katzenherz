import { launchMail } from '../auth/launch-mail'
type Settings = {
  ORIGIN?: string
  SMTP_HOST?: string
  SMTP_PORT?: number | string
  KH_STAGE?: string
}

// Both destinations are isolated Mailpit sinks. Never accept arbitrary relays.
export function mailpit(settings: Settings) {
  const { ORIGIN, SMTP_HOST, SMTP_PORT, KH_STAGE } = settings
  if (ORIGIN) {
    const origin = new URL(ORIGIN)
    if (ORIGIN === origin.origin) {
      if (
        !KH_STAGE &&
        ['localhost', '127.0.0.1'].includes(origin.hostname) &&
        SMTP_HOST === '127.0.0.1' &&
        Number(SMTP_PORT) === 51025
      )
        return { host: '127.0.0.1', port: 51025 }
      if (
        KH_STAGE === 'staging' &&
        origin.protocol === 'https:' &&
        SMTP_HOST === 'mailpit' &&
        Number(SMTP_PORT) === 1025
      )
        return { host: 'mailpit', port: 1025 }
    }
  }
  throw Error('Isolated Mailpit required')
}

export function deliveryMail(env: NodeJS.ProcessEnv, recipient: string) {
  if (env.KH_STAGE === 'production') {
    const binding = launchMail(env, recipient)
    if (!binding || env.KH_MAIL_APPROVED !== 'yes') throw Error('Live delivery not configured')
    return binding
  }
  return { transport: mailpit(env), from: 'KatzenHerz <mail@example.test>', to: recipient }
}
export function contactMail(env: NodeJS.ProcessEnv) {
  return deliveryMail(
    env,
    env.KH_STAGE === 'production' ? (env.KH_CONTACT_INBOX ?? '') : 'contact@example.test',
  )
}
