import type { services } from './lib/server/services'
import type { Locale } from './lib/i18n'
declare global {
  namespace App {
    interface Locals extends ReturnType<typeof services> {
      locale: Locale
      member: string | null
      editorPending: boolean
    }
  }
}
