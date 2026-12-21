import type { Locale } from './i18n'
const de = {
  link: 'App installieren',
  title: 'für unterwegs',
  intro:
    'Lege die Website auf deinem Startbildschirm ab. Du kannst sie jederzeit auch im Browser nutzen.',
  phone: 'Auf deinem Telefon',
  ios: [
    'Öffne KatzenHerz in Safari und tippe auf „Teilen“.',
    'Wähle „Zum Home-Bildschirm“. Fehlt die Option, prüfe „Aktionen bearbeiten“.',
    'Aktiviere „Als Web-App öffnen“, falls angezeigt, und tippe auf „Hinzufügen“.',
  ],
  android: [
    'Öffne KatzenHerz in Chrome und tippe auf das Menü ⋮.',
    'Wähle „Zum Startbildschirm hinzufügen“ und dann „Installieren“.',
    'Bestätige die Installation. Wenn die Option fehlt, nutze KatzenHerz weiter im Browser.',
  ],
  launch:
    'Beim Start öffnet sich die Startseite. Für die mit Passkey angemeldete Redaktion öffnet sich der Chat.',
  home: 'Startseite ansehen',
  ready: 'Du nutzt KatzenHerz bereits als App.',
  chat: 'Zum Chat',
  site: 'Zur Website',
  retry: 'Erneut versuchen',
  offline: 'Keine Verbindung. Bitte verbinde dich mit dem Internet und versuche es erneut.',
}
export const install: Record<Locale, typeof de> = {
  de,
  'de-CH': de,
  en: {
    link: 'Install app',
    title: 'on the go',
    intro: 'Add the website to your home screen. You can always keep using it in your browser.',
    phone: 'On your phone',
    ios: [
      'Open KatzenHerz in Safari and tap Share.',
      'Choose Add to Home Screen. If it’s missing, check Edit Actions.',
      'Turn on Open as Web App if shown, then tap Add.',
    ],
    android: [
      'Open KatzenHerz in Chrome and tap the ⋮ menu.',
      'Choose Add to Home screen, then Install.',
      'Confirm installation. If the option is missing, keep using KatzenHerz in your browser.',
    ],
    launch: 'The app opens on the homepage. Editors signed in with a passkey go straight to chat.',
    home: 'View homepage',
    ready: 'You’re already using KatzenHerz as an app.',
    chat: 'Back to chat',
    site: 'View website',
    retry: 'Try again',
    offline: 'You’re offline. Connect to the internet and try again.',
  },
  el: {
    link: 'Εγκατάσταση εφαρμογής',
    title: 'παντού μαζί σας',
    intro:
      'Προσθέστε τον ιστότοπο στην αρχική οθόνη. Μπορείτε πάντα να χρησιμοποιείτε το πρόγραμμα περιήγησης.',
    phone: 'Στο κινητό σας',
    ios: [
      'Ανοίξτε το KatzenHerz στο Safari και πατήστε «Κοινή χρήση».',
      'Επιλέξτε «Προσθήκη στην οθόνη Αφετηρίας». Αν λείπει, ελέγξτε την «Επεξεργασία ενεργειών».',
      'Ενεργοποιήστε το «Άνοιγμα ως εφαρμογή ιστού», αν εμφανίζεται, και πατήστε «Προσθήκη».',
    ],
    android: [
      'Ανοίξτε το KatzenHerz στο Chrome και πατήστε το μενού ⋮.',
      'Επιλέξτε «Προσθήκη στην αρχική οθόνη» και μετά «Εγκατάσταση».',
      'Επιβεβαιώστε την εγκατάσταση. Αν δεν υπάρχει η επιλογή, συνεχίστε στο πρόγραμμα περιήγησης.',
    ],
    launch:
      'Η εφαρμογή ανοίγει στην αρχική σελίδα. Τα μέλη της συντακτικής ομάδας που έχουν συνδεθεί με κλειδί πρόσβασης μεταφέρονται στη συνομιλία.',
    home: 'Προβολή αρχικής σελίδας',
    ready: 'Χρησιμοποιείτε ήδη το KatzenHerz ως εφαρμογή.',
    chat: 'Στη συνομιλία',
    site: 'Στον ιστότοπο',
    retry: 'Δοκιμάστε ξανά',
    offline: 'Δεν υπάρχει σύνδεση. Συνδεθείτε στο διαδίκτυο και δοκιμάστε ξανά.',
  },
}
