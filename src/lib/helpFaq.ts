import { contributionsCopy } from './contribution'
import { giving } from './giving'
import type { Locale } from './i18n'

export const importedHelpAnswer =
  'Futter wird jeden Tag gebraucht. Eine Patenschaft hilft uns, die regelmässigen Einkäufe zu planen. Bei Verletzungen oder einer Operation können wir mit Spenden rasch helfen. Auch der Online-Flohmarkt von KatzenHerz trägt dazu bei, die Versorgung zu finanzieren.'

// Older page revisions can contain the original sponsorship FAQ in the impact slot.
const legacyAnswers = new Set([
  importedHelpAnswer,
  'Mehrere Menschen können dieselbe Katze unterstützen. Für CHF 15 pro Monat erhältst du private Updates und kannst dem Team Fragen stellen.',
  'Several people can support the same cat. For CHF 15 a month you get private updates and can ask the team questions.',
  'Πολλοί άνθρωποι μπορούν να στηρίζουν την ίδια γάτα. Με 15 CHF τον μήνα λαμβάνετε ιδιωτικές ενημερώσεις και μπορείτε να κάνετε ερωτήσεις στην ομάδα.',
])
export function isLegacyHelpAnswer(answer: string) {
  return legacyAnswers.has(answer)
}

function german(swiss: boolean) {
  const regularly = swiss ? 'regelmässig' : 'regelmäßig'
  return {
    sponsor: [
      'Wie funktioniert eine Patenschaft?',
      'Du wählst eine Katze und deinen Monatsbeitrag ab CHF 15. Damit hilfst du, die Katzen satt und sicher zu halten. Im Mitgliederbereich kannst du den Betrag für die nächste Zahlung ändern.',
      `Von deiner Patenkatze bekommst du ${regularly} private Fotos und Nachrichten. Wenn du etwas wissen möchtest, kannst du unserem Team direkt Fragen stellen.`,
      'Eine Katze kann mehrere Patinnen und Paten haben. Zusammen seid ihr wie eine kleine Familie für sie.',
    ],
    cancel: [
      'Kann ich monatlich kündigen?',
      'Ja. Du kannst deine Patenschaft jederzeit in deinem Account kündigen. Sie läuft bis zum Ende des bereits bezahlten Zeitraums. Danach buchen wir nichts mehr ab.',
      'Deine persönlichen Nachrichten und die Beiträge aus deiner Patenschaft bleiben im Mitgliederbereich erhalten. Wenn du dieselbe Katze später wieder unterstützt, kannst du auch nachlesen, was du in der Zwischenzeit verpasst hast. Solange deine Patenschaft läuft, kommen neue Nachrichten und Fotos dazu.',
    ],
    guest: [
      'Kann ich auch ohne Account spenden?',
      'Ja, für eine einmalige Spende brauchst du keinen Account. Damit hilfst du uns zum Beispiel, Futter und Tierarztbesuche zu bezahlen.',
      'Für eine Patenschaft brauchst du einen Account. So können wir dir Fotos und Nachrichten von deiner Patenkatze persönlich schicken.',
    ],
    certificate: ['Bekomme ich eine Spendenbescheinigung?', giving.de.certificate],
    impact: [
      'Was bewirkt deine Unterstützung?',
      `Futter brauchen die Katzen jeden Tag. Mit einer Patenschaft hilfst du uns, die ${regularly}en Futtereinkäufe zu planen und langfristig auch ${swiss ? 'grössere' : 'größere'} Projekte umzusetzen.`,
      'Wenn sich eine Katze verletzt oder operiert werden muss, können wir dank deiner Spende schnell handeln und die Behandlung bezahlen.',
    ],
    updates: [
      'Wie erfahre ich, wie es meiner Katze geht?',
      'In deinem persönlichen Mitgliederbereich findest du Fotos und Nachrichten von deiner Patenkatze. Dort erfährst du, wie es ihr geht, und kannst unserem Team direkt Fragen stellen.',
    ],
    gift: [
      'Wie funktioniert eine Geschenkpatenschaft?',
      'Melde dich an und wähle eine Katze, das Startdatum und die Laufzeit. Du zahlst einmalig CHF 45 für 3 Monate, CHF 90 für 6 Monate oder CHF 180 für 12 Monate.',
      'Wir erstellen eine digitale Karte mit dem Namen der beschenkten Person und deiner persönlichen Nachricht. Du kannst sie herunterladen und selbst überreichen. Auf Wunsch schicken wir die Einladung am Starttag direkt per E-Mail.',
      'Die Geschenkpatenschaft endet automatisch. Danach kann die beschenkte Person die Katze mit einer eigenen monatlichen Patenschaft weiter begleiten.',
    ],
    recognition: [
      'Ist mein Name öffentlich sichtbar?',
      'Nur wenn du ausdrücklich zustimmst. ' + contributionsCopy.de.explain,
      contributionsCopy.de.pending,
    ],
    overdue: [
      'Was passiert, wenn eine Monatszahlung ausbleibt?',
      'Nach einer fehlgeschlagenen Abbuchung kannst du noch sieben Tage lang neue Beiträge lesen. Danach bleiben deine persönlichen Nachrichten und Beiträge aus bezahlten Zeiträumen sichtbar.',
      giving.de.overdue,
    ],
    adoption: [
      'Kann ich eine Katze adoptieren?',
      'Der Verein KatzenHerz vermittelt selbst keine Katzen zur Adoption. Möchtest du einer Katze ein Zuhause schenken? Schreib uns gerne. Wir bringen dich mit Menschen in Griechenland in Kontakt, die Katzen vermitteln.',
    ],
    transfer: [
      'Ich überweise bereits. Wie bekomme ich Zugang zum Mitgliederbereich?',
      'Danke, dass du die Katzen schon unterstützt! Schreib Pascale, wie du bisher hilfst. Sie erfasst deine Überweisungen und lädt dich per E-Mail ein. Melde dich mit dieser Adresse an und bestätige die Verknüpfung im Mitgliederbereich. Du brauchst keine zweite Patenschaft.',
      'Du kannst weiter überweisen wie bisher. Möchtest du online zahlen, stimme den Wechsel zuerst mit Pascale ab und stoppe einen allfälligen Dauerauftrag selbst.',
    ],
  }
}

export const helpFaq: Record<Locale, ReturnType<typeof german>> = {
  de: german(false),
  'de-CH': german(true),
  en: {
    sponsor: [
      'How does sponsorship work?',
      'Choose a cat and a monthly amount from CHF 15. You help keep the cats safe and well fed. You can change the amount for your next payment in your members’ area.',
      'You’ll get regular private photos and updates about your cat and can ask our team questions directly. A cat can have several sponsors. Together, you’re like a little family looking out for them.',
    ],
    cancel: [
      'Can I cancel each month?',
      'Yes. Cancel anytime in your account. Your sponsorship continues until the end of the period you’ve paid for. We won’t charge you again.',
      'Your personal messages and posts from your sponsorship stay in your members’ area. If you sponsor the same cat again, you can catch up on posts you missed and get new photos and updates while you’re a sponsor.',
    ],
    guest: [
      'Can I donate without an account?',
      'Yes, you can make a one-time donation without an account. Your gift helps pay for food and visits to the vet.',
      'You’ll need an account to sponsor a cat so we can share photos and news with you privately.',
    ],
    certificate: ['Will I receive a donation certificate?', giving.en.certificate],
    impact: [
      'What difference does my support make?',
      'The cats need food every day. Monthly sponsorships help us plan regular food purchases and take on larger projects over time.',
      'If a cat gets hurt or needs surgery, your donation helps us act quickly and pay for treatment.',
    ],
    updates: [
      'How will I know how my cat is doing?',
      'You’ll find photos and personal updates about your cat in your private members’ area. You can ask our team questions there, too.',
    ],
    gift: [
      'How does a gift sponsorship work?',
      'Sign in and choose a cat, a start date and a duration. You pay once, CHF 45 for 3 months, CHF 90 for 6 months or CHF 180 for 12 months.',
      'We’ll create a digital card with the recipient’s name and your message. Download it to give in person, or ask us to email the invitation directly on the start date.',
      'The gift ends automatically. Afterwards, the recipient can keep supporting the same cat by starting a monthly sponsorship.',
    ],
    recognition: [
      'Will my name be public?',
      'Only if you opt in. ' + contributionsCopy.en.explain,
      contributionsCopy.en.pending,
    ],
    overdue: [
      'What if I miss a monthly payment?',
      'You can still read new posts for seven days after a failed payment. After that, you keep your personal messages and posts from paid periods.',
      giving.en.overdue,
    ],
    adoption: [
      'Can I adopt a cat?',
      'KatzenHerz does not arrange adoptions. If you’d like to give a cat a home, please get in touch. We’re happy to connect you with people in Greece who arrange adoptions.',
    ],
    transfer: [
      'I already pay by bank transfer. How do I get access?',
      'Thank you for supporting the cats! Contact Pascale so she can record your transfers and email you an invitation. Sign in with the invited address and confirm the link in your members’ area. You don’t need a second sponsorship.',
      'Your transfers continue as before unless you choose to switch to online payments. Coordinate the switch with Pascale and stop any standing order yourself before you switch.',
    ],
  },
  el: {
    sponsor: [
      'Πώς λειτουργεί η αναδοχή;',
      'Διαλέγεις μια γάτα και το μηνιαίο ποσό σου από 15 CHF. Βοηθάς τις γάτες μας να έχουν τροφή και ασφάλεια. Στον χώρο μελών μπορείς να αλλάξεις το ποσό για την επόμενη πληρωμή.',
      'Λαμβάνεις τακτικά ιδιωτικές ενημερώσεις και φωτογραφίες της γάτας σου και μπορείς να κάνεις ερωτήσεις στην ομάδα μας. Μια γάτα μπορεί να έχει πολλούς αναδόχους. Μαζί είστε σαν μια μικρή οικογένεια για εκείνη.',
    ],
    cancel: [
      'Μπορώ να διακόψω την αναδοχή κάθε μήνα;',
      'Ναι. Μπορείς να ακυρώσεις την αναδοχή όποτε θέλεις από τον λογαριασμό σου. Ισχύει μέχρι το τέλος της περιόδου που έχεις πληρώσει. Μετά δεν θα χρεωθείς ξανά.',
      'Τα προσωπικά σου μηνύματα και οι αναρτήσεις της περιόδου αναδοχής παραμένουν στον χώρο μελών. Αν στηρίξεις ξανά την ίδια γάτα, θα δεις και όσα έχασες στο μεταξύ. Όσο διαρκεί η αναδοχή σου, θα λαμβάνεις νέες φωτογραφίες και ενημερώσεις.',
    ],
    guest: [
      'Μπορώ να κάνω δωρεά χωρίς λογαριασμό;',
      'Ναι, για μια εφάπαξ δωρεά δεν χρειάζεσαι λογαριασμό. Μας βοηθάς να πληρώνουμε την τροφή και τις επισκέψεις στον κτηνίατρο.',
      'Για την αναδοχή χρειάζεσαι λογαριασμό, ώστε να σου στέλνουμε ιδιωτικά φωτογραφίες και νέα της γάτας σου.',
    ],
    certificate: ['Θα λάβω βεβαίωση δωρεάς;', giving.el.certificate],
    impact: [
      'Τι προσφέρει η στήριξή μου;',
      'Οι γάτες χρειάζονται τροφή κάθε μέρα. Με την αναδοχή μάς βοηθάς να προγραμματίζουμε τις τακτικές αγορές τροφής και να υλοποιούμε μεγαλύτερα έργα σε βάθος χρόνου.',
      'Αν μια γάτα τραυματιστεί ή χρειαστεί επέμβαση, χάρη στη δωρεά σου μπορούμε να δράσουμε άμεσα και να πληρώσουμε τη θεραπεία.',
    ],
    updates: [
      'Πώς θα μαθαίνω νέα της γάτας μου;',
      'Στον προσωπικό σου χώρο μελών θα βρίσκεις φωτογραφίες και νέα της γάτας σου. Εκεί μπορείς επίσης να κάνεις ερωτήσεις στην ομάδα μας.',
    ],
    gift: [
      'Πώς λειτουργεί η αναδοχή ως δώρο;',
      'Συνδέσου και διάλεξε γάτα, ημερομηνία έναρξης και διάρκεια. Πληρώνεις μία φορά 45 CHF για 3 μήνες, 90 CHF για 6 μήνες ή 180 CHF για 12 μήνες.',
      'Ετοιμάζουμε μια ψηφιακή κάρτα με το όνομα του παραλήπτη και το μήνυμά σου. Μπορείς να την κατεβάσεις και να την προσφέρεις προσωπικά. Αν θέλεις, στέλνουμε την πρόσκληση με email την ημέρα έναρξης.',
      'Η αναδοχή λήγει αυτόματα. Έπειτα, το άτομο που έλαβε το δώρο μπορεί να συνεχίσει να στηρίζει την ίδια γάτα με δική του μηνιαία αναδοχή.',
    ],
    recognition: [
      'Θα φαίνεται δημόσια το όνομά μου;',
      'Μόνο αν δώσεις τη συγκατάθεσή σου. ' + contributionsCopy.el.explain,
      contributionsCopy.el.pending,
    ],
    overdue: [
      'Τι γίνεται αν καθυστερήσει η μηνιαία πληρωμή;',
      'Μετά από αποτυχημένη πληρωμή έχεις πρόσβαση σε νέες αναρτήσεις για επτά ημέρες. Έπειτα διατηρείς τα προσωπικά μηνύματα και τις αναρτήσεις των πληρωμένων περιόδων.',
      giving.el.overdue,
    ],
    adoption: [
      'Μπορώ να υιοθετήσω μια γάτα;',
      'Ο σύλλογος KatzenHerz δεν αναλαμβάνει υιοθεσίες. Αν θέλεις να προσφέρεις ένα σπίτι σε μια γάτα, γράψε μας. Θα χαρούμε να σε φέρουμε σε επαφή με ανθρώπους στην Ελλάδα που αναλαμβάνουν υιοθεσίες.',
    ],
    transfer: [
      'Κάνω ήδη τραπεζικές μεταφορές. Πώς αποκτώ πρόσβαση;',
      'Ευχαριστούμε που στηρίζεις τις γάτες! Γράψε στην Pascale για να καταχωρίσει τις μεταφορές σου και να σου στείλει πρόσκληση με email. Συνδέσου με την ίδια διεύθυνση και επιβεβαίωσε τη σύνδεση στον χώρο μελών. Δεν χρειάζεται δεύτερη αναδοχή.',
      'Μπορείς να συνεχίσεις τις μεταφορές όπως πριν. Αν επιλέξεις ηλεκτρονική πληρωμή, συνεννοήσου πρώτα με την Pascale και ακύρωσε τυχόν πάγια εντολή στην τράπεζά σου.',
    ],
  },
}
