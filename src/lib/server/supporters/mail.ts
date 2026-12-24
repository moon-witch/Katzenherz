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
