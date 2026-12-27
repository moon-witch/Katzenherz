import type { Reroute } from '@sveltejs/kit'
import { isLocale } from './lib/i18n'

// Only route matching uses this segment. Request language comes from the
// server hook. Keep APIs, PWA launch, static files and discovery endpoints intact.
export const reroute: Reroute = ({ url }) => {
  const path = url.pathname
  if (path === '/') return '/de'
  if (isLocale(path.split('/')[1])) return
  if (
    /^\/(admin|aktionen|aktuelles|anmelden|arbeit|beitrag|einladung|erinnerung|helfen|installieren|jahresrueckblick-2026|katzen|kontakt|mein-bereich|patenschaft|schenken|spenden|verein)(?:\/|$)/.test(
      path,
    )
  )
    return '/de' + path
}
