import type { services } from './lib/server/services'
import type { Locale } from './lib/i18n'
declare global {
  namespace App {
    interface PageData {
      locale: Locale
      origin: string
      path: string
      currency: 'CHF' | 'EUR'
      eurRate: number | null
    }
    interface PageState {
      assistant?: boolean
    }
    interface Locals extends ReturnType<typeof services> {
      currency: 'CHF' | 'EUR'
      locale: Locale
      prefix: string
      destination?: string
      editor: string | null
      sid: string
      user: string
      requestId: string
      member: string | null
      editorPending: boolean
    }
  }
}
