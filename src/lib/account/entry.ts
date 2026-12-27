import type { Locale } from '../i18n'
export function entryCopy(l: Locale, name: string, place: string) {
  if (l === 'en')
    return {
      back: 'Back',
      resend: 'Send another code',
      countdown: 'Request another code in',
      expired: 'The code is invalid or expired. Try again or request a new one.',
      wait: 'Please wait a minute before trying again.',
      offline: 'Offline. Reconnect to continue.',
      busy: 'Please wait…',
      done: name + ' saved to favourites.',
      answer: 'Sign in to read your private reply.',
      save: 'Save ' + name,
      why: 'With a free account you can find ' + name + ' from ' + place + ' again anytime.',
      saved: 'Your favourite cats',
      devices: 'Save cats and find them on all your devices.',
      account: 'Welcome to KatzenHerz',
      area: 'Find your sponsorships, private updates and donations here.',
      updates: 'As a sponsor, you’ll find private updates in your members’ area.',
      free: 'Your account is free.',
    }
  if (l === 'el')
    return {
      back: 'Πίσω',
      resend: 'Νέος κωδικός',
      countdown: 'Νέος κωδικός σε',
      expired: 'Ο κωδικός είναι άκυρος ή έληξε. Δοκίμασε ξανά ή ζήτησε νέο κωδικό.',
      wait: 'Περίμενε ένα λεπτό και δοκίμασε ξανά.',
      offline: 'Εκτός σύνδεσης. Συνδέσου για να συνεχίσεις.',
      busy: 'Περίμενε…',
      done: name + ' · Αποθηκεύτηκε στα αγαπημένα.',
      answer: 'Συνδέσου για να διαβάσεις την προσωπική απάντηση.',
      save: 'Αποθήκευση · ' + name,
      why: 'Με δωρεάν λογαριασμό βρίσκεις ξανά τη γάτα ' + name + ' από ' + place + '.',
      saved: 'Οι αγαπημένες σου γάτες',
      devices: 'Αποθήκευσε γάτες σε όλες τις συσκευές σου.',
      account: 'Καλώς ήρθες στο KatzenHerz',
      area: 'Εδώ θα βρεις τις αναδοχές, τις προσωπικές ενημερώσεις και τις δωρεές σου.',
      updates: 'Ως ανάδοχος λαμβάνεις προσωπικές ενημερώσεις στον χώρο μελών.',
      free: 'Ο λογαριασμός είναι δωρεάν.',
    }
  return {
    back: 'Zurück',
    resend: 'Neuen Code anfordern',
    countdown: 'Neuer Code in',
    expired:
      'Der Code ist ungültig oder abgelaufen. Versuche es erneut oder fordere einen neuen Code an.',
    wait: 'Bitte warte eine Minute und versuche es erneut.',
    offline: 'Du bist offline. Verbinde dich erneut, um fortzufahren.',
    busy: 'Einen Moment bitte…',
    done: name + ' wurde in deinen Favoriten gespeichert.',
    answer: 'Melde dich an, um deine private Antwort zu lesen.',
    save: name + ' merken',
    why:
      'Mit einem kostenlosen Account findest du ' + name + ' aus ' + place + ' jederzeit wieder.',
    saved: 'Deine Lieblingskatzen',
    devices: 'Speichere Katzen und finde sie auf all deinen Geräten wieder.',
    account: 'Willkommen bei KatzenHerz',
    area: 'Hier findest du deine Patenschaften, persönlichen Updates und Spenden.',
    updates: 'Als Patin oder Pate bekommst du persönliche Nachrichten im Mitgliederbereich.',
    free: 'Dein Account ist kostenlos.',
  }
}
