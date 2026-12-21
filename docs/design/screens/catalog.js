const sections={
 'Verein & Hilfe':{about:'Über uns',work:'Unsere Arbeit',crete:'Chania auf Kreta',athens:'Peristeri bei Athen',help:'Helfen',news:'Aktuelles',story:'Eine Geschichte',memorial:'In Erinnerung',contact:'Kontakt',donate:'Einmal spenden',campaign:'Spendenaktion',gift:'Patenschaft schenken',login:'Anmelden',claim:'Geschenk einlösen',install:'App installieren',missing:'Seite nicht gefunden'},
 'Mein Bereich':{plans:'Patenschaften',timeline:'Verlauf',video:'Videobericht',note:'Persönliche Nachricht',questions:'Private Fragen',saved:'Favoriten',impact:'Spenden & Wirkung',gifts:'Meine Geschenke',billing:'Zahlungen',retry:'Zahlung nachholen',alerts:'Benachrichtigungen',settings:'Konto'},
 'Redaktion':{tasks:'Entwürfe & Uploads',imports:'Instagram',animals:'Katzen verwalten',edit:'Profil bearbeiten',pages:'Website & Sprachen',inbox:'Posteingang',funds:'Beiträge & Zahlungen',cases:'Zahlungsfall',fundraiser:'Aktion bearbeiten',farewell:'Gedenkfall',history:'Verlauf',offline:'Offline arbeiten'}
}
const titles=Object.assign({},...Object.values(sections))
const hrefFor=(key,q='')=>key.includes('.html')?key:'site.html?view='+key+q

