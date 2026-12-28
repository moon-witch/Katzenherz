import type { Locale } from '../i18n'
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
  launch: 'Über das Symbol auf deinem Startbildschirm kommst du direkt zu KatzenHerz.',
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
    launch: 'Tap the icon on your home screen to open KatzenHerz.',
    home: 'View homepage',
    ready: 'You’re already using KatzenHerz as an app.',
    chat: 'Back to chat',
    site: 'View website',
    retry: 'Try again',
    offline: 'You’re offline. Connect to the internet and try again.',
  },
  el: {
    link: 'Εγκατάσταση εφαρμογής',
    title: 'παντού μαζί σου',
    intro:
      'Πρόσθεσε το KatzenHerz στην αρχική οθόνη σου. Μπορείς πάντα να το ανοίγεις και από το πρόγραμμα περιήγησης.',
    phone: 'Στο κινητό σου',
    ios: [
      'Άνοιξε το KatzenHerz στο Safari και πάτησε «Κοινή χρήση».',
      'Επίλεξε «Προσθήκη στην οθόνη Αφετηρίας». Αν λείπει, έλεγξε την «Επεξεργασία ενεργειών».',
      'Ενεργοποίησε το «Άνοιγμα ως εφαρμογή ιστού», αν εμφανίζεται, και πάτησε «Προσθήκη».',
    ],
    android: [
      'Άνοιξε το KatzenHerz στο Chrome και πάτησε το μενού ⋮.',
      'Επίλεξε «Προσθήκη στην αρχική οθόνη» και μετά «Εγκατάσταση».',
      'Επιβεβαίωσε την εγκατάσταση. Αν δεν υπάρχει η επιλογή, συνέχισε στο πρόγραμμα περιήγησης.',
    ],
    launch: 'Πάτησε το εικονίδιο στην αρχική οθόνη για να ανοίξεις το KatzenHerz.',
    home: 'Προβολή αρχικής σελίδας',
    ready: 'Χρησιμοποιείς ήδη το KatzenHerz ως εφαρμογή.',
    chat: 'Στη συνομιλία',
    site: 'Στον ιστότοπο',
    retry: 'Δοκίμασε ξανά',
    offline: 'Δεν υπάρχει σύνδεση. Συνδέσου στο διαδίκτυο και δοκίμασε ξανά.',
  },
}
