
const redLink=(key,label)=>link('admin.html?cat='+key,label)
screens.tasks=()=>intro('Deine <em>Entwürfe</em>','Jede Aufgabe hat einen eigenen Chat mit Fotos, Notizen und Bearbeitungsstand.')+box(item('Pirate · Privates Update','Heute, 10:14 · Zur Prüfung',redLink(311,'Fortsetzen'),shots[0])+item('Cali · Privates Update','Heute, 09:05 · Zur Prüfung',redLink(51,'Fortsetzen'),shots[4])+item('Videobericht · Chania','Gestern · Upload unterbrochen',link('offline','Upload prüfen')))+link('edit','Neue Katze anlegen','action','&new=1')+link('imports','Instagram prüfen')
screens.imports=()=>intro('Von <em>Instagram</em>','@katzenherz2020 · Zuletzt synchronisiert um 10:12 · Ein neuer Beitrag')+split(printOf(shots[4],'Chania · 21. Dezember')+prose('Originalbeitrag','„Cali hat heute zwischen den Gänseblümchen gefrühstückt. #Chania“')+'<small>Beispiel IG-051 · Auf Instagram öffentlich</small>',form('<h2>Zuordnung prüfen</h2><p>Name und Ortsangabe passen zu Cali. Bitte vergleiche das Foto mit dem Profil.</p>'+item('Cali · Nr. 51','Chania, Kreta','',images[51])+select('Katze','match',['Cali · 51','Pirate · 311','Keine Zuordnung'])+select('Ort','region',['Chania','Peristeri','Unbekannt'])+select('Ziel','target',['Privates Update für Paten','Öffentliche Geschichte'])+'<small>Der Import versendet keine Nachrichten.</small>','Entwurf öffnen')+btn('ignore','Vorschlag verwerfen','more'))
screens.animals=()=>intro('Unsere <em>Katzen</em>','Profile, Sichtbarkeit und Patenschaften')+link('edit','Neue Katze anlegen','action','&new=1')+box(cats.map(c=>item(c.name+' · '+c.id,locationFor(c),link('edit','Bearbeiten','more','&cat='+c.id),images[c.id])).join(''))+link('farewell','Gedenkfall bearbeiten')
const isNew=params.has('new')
const pageKeys=['about','work','help','news','contact','story','crete','athens']
const editing=pageKeys.includes(params.get('page'))?params.get('page'):'about'
const publicText={about:'Pascale verbindet von der Schweiz aus die Menschen, die helfen möchten, mit Piroska auf Kreta und Dora bei Athen.',work:'In Chania und Peristeri helfen wir Katzen auf der Straße und in geschützter Unterkunft.',help:'Begleite eine Katze über längere Zeit oder hilf ganz spontan.',news:'Öffentliche Geschichten und Nachrichten aus beiden Regionen.',contact:'Pascale beantwortet deine Fragen zum Verein und vermittelt den Kontakt nach Griechenland.',story:'Piroska hat Cali heute zwischen den Gänseblümchen entdeckt.',crete:'Piroska besucht regelmäßig die Futterstellen in Chania.',athens:'Dora bietet kranken Katzen einen sicheren Ort.'}
const pagePics={about:scenes[5],work:scenes[35],help:shots[0],news:shots[4],contact:shots[8],story:shots[4],crete:scenes[16],athens:scenes[35]}
const editorForm=(title,body,img,extras='',alt='')=>split(form(field('Titel oder Name','title',title)+extras+area('Deutscher Ausgangstext','copy',body)+area('Alternativtext','alt',alt)+check('Bildrechte und Quelle bestätigt','rights')+'<small>Vor der Freigabe prüfst du Sprachen, Darstellung und Empfänger.</small>','Zur Prüfung'),'<div id="editorPhoto">'+printOf(img,'Bildvorschau')+'</div><label>Foto ersetzen<input type="file" id="file" accept="image/*"></label>')
screens.edit=()=>intro(isNew?'Neue <em>Katze</em>':'Profil von <em>'+chosen.name+'</em>',isNew?'Neues öffentliches Profil · Entwurf':'Nr. '+chosen.id+' · '+locationFor(chosen)+' · Öffentliche Profilseite')+box(area('Auftrag an die Assistenz','instruction',isNew?'Lege ein Profil für Nala in Chania an. Sie ist neugierig und schläft gerne unter Olivenbäumen.':'Kürze die Geschichte und stelle den Alltag in den Mittelpunkt.')+btn('suggest','Vorschlag vorbereiten','more'))+editorForm(isNew?'':chosen.name,isNew?'':chosen.story,isNew?scenes[16]:images[chosen.id],select('Standort','place',chosen.place==='Athen'?['Peristeri','Chania']:['Chania','Peristeri'])+field('Persönlichkeit','character',isNew?'':'Ruhig und aufmerksam')+field('Besonderheiten','needs',chosen.need||'Keine bekannt')+select('Patenschaft','availability',['Offen','Geschlossen','Profil zurückziehen']),isNew?'':chosen.name+' in '+locationFor(chosen))
screens.pages=()=>intro('Website & <em>Sprachen</em>','Wähle die Seite, die du bearbeiten möchtest.')+'<nav class="tabs">'+pageKeys.map(k=>link('pages',titles[k],k===editing?'selected':'','&page='+k)).join('')+'</nav>'+editorForm(titles[editing],publicText[editing],pagePics[editing],'','Aufnahme aus dem Katzenalltag')
screens.inbox=()=>thread(true)
screens.funds=()=>intro('Beiträge & <em>Zahlungen</em>','Geschützter Bereich · Kein Zugriff durch die Assistenz')+box('<h2>Abgleich vom 21. Dezember</h2>'+field('Referenz suchen','searchRef','','search')+'<div id="records">'+[['PP-2041','Pirate · CHF 15 · Bestätigung fehlt'],['TW-2290','Cali · CHF 15 · Bestätigt'],['PP-1980','Spende · CHF 5 · Rückerstattet'],['TW-2120','Geschenk · Einladung ausstehend']].map(([id,t])=>item(id,t,link('cases','Details','more','&ref='+id))).join('')+'</div><p id="none" hidden>Keine passende Referenz.</p>')+link('fundraiser','Spendenaktion verwalten')
const ref=['PP-2041','TW-2290','PP-1980','TW-2120'].includes(params.get('ref'))?params.get('ref'):'PP-2041'
const facts={'PP-2041':['Pirate · CHF 15','Bestätigung fehlt','Keine zweite Abbuchung auslösen. Beim Anbieter prüfen.'],'TW-2290':['Cali · CHF 15','Bestätigt','Zahlung wurde einmal verbucht.'],'PP-1980':['Verein · CHF 5','Rückerstattet','Die Teilrückzahlung ist im Spendenverlauf enthalten.'],'TW-2120':['Geschenk · Cali','Einladung ausstehend','Zustellung vor einem erneuten Versand prüfen.']}[ref]
screens.cases=()=>intro('Vorgang '+ref,facts[0])+box('<h2>'+facts[1]+'</h2>'+item('21. Dezember · 09:00','Anfrage beim Anbieter')+item('21. Dezember · 09:05',facts[2])+'<p>Der Abgleich ändert keine Buchungen.</p>'+btn('reconcile','Status erneut abgleichen'))+link('funds','Alle Beiträge')
screens.fundraiser=()=>intro('Spendenaktion <em>bearbeiten</em>','Laufende Aktion · Nur bestätigte Beiträge abzüglich Erstattungen')+meter+editorForm('Warme Plätze für kalte Nächte','Mit wetterfesten Schlafhäusern schützen wir die Katzen in Chania vor Wind und Regen.',scenes[5],field('Ziel in CHF','goal',3000,'number','min="1"')+field('Ende','until','2027-01-31','date')+select('Status','status',['Offen','Beenden']),'Drei Katzen kuscheln sich aneinander.')
screens.farewell=()=>intro('Abschied von <em>Miro</em>','Fiktiver Gedenkfall · Nur für die Redaktion')+split(box('<h2>Privat erfassen</h2><p>Stoppt neue Patenschaften, Abbuchungen und Routinebenachrichtigungen. Keine automatische Mitteilung.</p>'+btn('record','Todesfall prüfen')+'<div id="follow" hidden>'+item('PayPal · 1 Vertrag','Kündigung bestätigt')+item('TWINT · 1 Vertrag','Bestätigung ausstehend',btn('followup','Nachprüfen','more'))+check('Restlaufzeit des Geschenks geklärt','remaining')+check('Beide Paten persönlich erreicht','reach')+check('Geschenkkontakte persönlich erreicht','giftReach')+btn('prepare','Gedenkseite vorbereiten')+'</div>'),printOf(scenes[26],'Symbolfoto','Athen'))+'<div id="memEdit" hidden></div>'
screens.history=()=>intro('Verlauf der <em>Redaktion</em>','Freigaben, Änderungen und Benachrichtigungen')+box(item('Über uns · Version 4','21. Dezember · Pascale · Öffentlich · Keine E-Mails',link('about','Ansehen'))+item('Über uns · Version 3','18. Dezember · Pascale · Keine E-Mails',link('pages','Als Entwurf öffnen','more','&rev=3'))+item('Pirate · Privates Update','15. Dezember · 2 E-Mails versendet · Unveränderter Versandverlauf',redLink(311,'Ansehen')))
screens.offline=()=>intro('Arbeiten ohne <em>Verbindung</em>','Ein Entwurf wartet auf diesem Gerät. In der Demo bleiben neue Eingaben nur auf dieser Seite.')+box('<div id="queue">'+item('Videobericht · Chania','Nur auf diesem Gerät · 4,2 MB')+'</div><progress id="transfer" value="35" max="100" aria-label="Upload"></progress><p id="state" role="status">Unterbrochen · 35 %</p>'+area('Notiz','offlineText','Heute an der Futterstelle in Chania.')+'<label>Foto oder Video hinzufügen<input type="file" id="media" accept="image/*,video/*" multiple></label>'+btn('resumeUpload','Verbindung wiederherstellen')+btn('storage','Speicher prüfen','more')+btn('logout','Abmelden','more'))


function editorial(){
 let pic=$('#editorPhoto img').src
 $('#file').onchange=e=>{
 const file=e.target.files[0];if(!file)return
 $('#editorPhoto img').src=pic=URL.createObjectURL(file)
 $('#alt').value='';$('#rights').checked=false
 }
 on('suggest',()=>{
 if(isNew){$('#title').value='Nala';$('#character').value='Neugierig';$('#alt').value='Rote Katze auf Kreta'}
 $('#copy').value=isNew?'Nala erkundet jeden Winkel ihrer Kolonie. Für den Mittagsschlaf zieht sie sich unter die Olivenbäume zurück.':chosen.story.split('. ')[0]+'.'
 flash('Beispielvorschlag · Bitte prüfen')
 })
 $('#rights').required=true
 submit(data=>{
 const title=textSafe(data.get('title')),desc=textSafe(data.get('copy')),alt=textSafe(data.get('alt'))
 const extra=[...$('main form').querySelectorAll('input,select')].filter(el=>el.id!=='title'&&el.id!=='rights').map(el=>textSafe(el.value)).join(' · ')
 const name=view==='edit'?'Katzenprofil':view==='farewell'?'Gedenkseite':view==='fundraiser'?'Spendenaktion':titles[editing]
 const lines=[desc,desc.replaceAll('ß','ss'),'','']
 const approved=new Set()
 let idx=0
 function inspect(){
 panel('Prüfung',`<strong>${name} · ${title}</strong><p>${extra}</p><p>${desc}</p><small>Bildrechte bestätigt · ${alt}</small>`+select('Sprachfassung','locale',langChoices)+area('Text · Leeres Feld zeigt das deutsche Original','localCopy','')+btn('approve','Fassung oder Rückfall bestätigen','more')+'<small id="score"></small>'+btn('previewEdit','Zur Vorschau'))
 $('#locale').selectedIndex=idx;$('#localCopy').value=lines[idx];$('#localCopy').readOnly=idx===0
 const sync=()=>{$('#score').textContent=approved.size+' von 4 Fassungen geprüft';$('#previewEdit').disabled=approved.size!==4}
 sync()
 $('#locale').onchange=e=>{idx=e.target.selectedIndex;inspect()}
 $('#localCopy').oninput=e=>{lines[idx]=e.target.value;approved.delete(idx);sync()}
 on('approve',()=>{approved.add(idx);if(approved.size<4){idx=lines.findIndex((v,i)=>!approved.has(i));inspect()}else sync()})
 on('previewEdit',()=>{idx=0;previewEdit()})
 }
 function previewEdit(){
 const withdrawing=data.get('availability')==='Profil zurückziehen'
 panel('Vorschau',select('Sprache','locale',langChoices)+'<div class="paperPanel proof">'+(withdrawing?'<h2>Profil nicht verfügbar</h2>':`<img src="${pic}" alt="${alt}"><h2>${title}</h2>${!lines[idx]?'<small>Deutsches Original</small>':''}<p>${textSafe(lines[idx]||lines[0])}</p><b>${extra}</b>${data.get('availability')==='Offen'?'<p>Patenschaft · CHF 15 pro Monat</p>':''}`)+'</div><h3>Zusammenfassung</h3><p>'+name+' · '+title+' · '+(withdrawing?'Nicht mehr sichtbar':'Text, 1 Bild und Sprachfassungen · Öffentlich sichtbar')+' · Keine Benachrichtigungen</p>'+btn('backEdit','Zurück zur Prüfung','more')+btn('publishEdit','Jetzt veröffentlichen'))
 $('#locale').selectedIndex=idx
 $('#locale').onchange=e=>{idx=e.target.selectedIndex;previewEdit()}
 on('backEdit',inspect)
 on('publishEdit',()=>{if(approved.size===4)panel('Freigabe simuliert','<p>Keine Live-Änderung und kein Versand.</p>'+link('history','Zum Verlauf'))})
 }
 inspect()
 })
}
function officeEvents(){
 if(['pages','fundraiser','edit'].includes(view)){
 if(params.has('rev'))$('#copy').value='Pascale koordiniert von der Schweiz aus die Hilfe für Straßenkatzen in Griechenland.'
 editorial()
 }
 if(view==='imports')submit(()=>{
 const i=$('#match').selectedIndex
 if(i===2||i!==$('#region').selectedIndex)return panel('Zuordnung offen','<p>Bitte prüfe Tier und Ort vor dem Übernehmen.</p>')
 if(i===1)return panel('Foto erneut prüfen','<p>Dieses Beispielbild zeigt Cali. Verwende für Pirate ein passendes Bild.</p>'+redLink(311,'Andere Aufgabe öffnen'))
 location.href=$('#target').selectedIndex?hrefFor('pages','&page=story'):'admin.html?cat=51&source=instagram'
 })
 on('ignore',()=>{$('main form').outerHTML=box('Vorschlag verworfen. Kein Versand.');$('#ignore').remove()})
 if(view==='funds')$('#searchRef').oninput=e=>{
 const items=[...document.querySelectorAll('#records .item')]
 items.forEach(el=>el.hidden=!el.innerText.toLowerCase().includes(e.target.value.toLowerCase())&&!el.textContent.toLowerCase().includes(e.target.value.toLowerCase()))
 $('#none').hidden=items.some(el=>!el.hidden)
 }
 on('reconcile',()=>panel('Abgleich abgeschlossen','<p>'+facts[1]+' · Keine Änderungen.</p>'))
 on('record',()=>{
 panel('Miro · Todesfall bestätigen','<p>Erfassung und Zahlungsstopp sind getrennt von der öffentlichen Gedenkseite.</p>'+btn('confirmRecord','Privat erfassen · Demo'))
 on('confirmRecord',()=>{
 modal.close();$('#record').hidden=true;$('#follow').hidden=false
 const update=()=>$('#prepare').disabled=!!$('#followup')||!!$('#follow input:not(:checked)')
 $('#follow').onchange=update;update()
 on('followup',()=>{$('#followup').closest('.item').innerHTML='TWINT · Kündigung bestätigt';update()})
 on('prepare',()=>{
 $('#memEdit').hidden=false;$('#memEdit').innerHTML=editorForm('In Erinnerung an Miro','Seine kleine Pfote an der Tür wird uns fehlen.',scenes[26],'','Illustratives Foto einer schwarzen Katze')
 editorial();$('#memEdit').scrollIntoView()
 })
 })
 })
 if(view==='offline'){
 $('#media').onchange=e=>{for(const f of e.target.files)$('#queue').insertAdjacentHTML('beforeend',item(textSafe(f.name),'Wartet · Nur in diesem Tab'))}
 on('storage',()=>panel('Wenig Speicher · Beispiel','<p>Für weitere Videos reicht der Platz nicht. Vorhandene Entwürfe behalten und zuerst synchronisieren.</p>'))
 on('logout',()=>panel('Lokale Arbeit verwerfen?','<p>Ungesicherte Fotos, Videos und Notizen gehen verloren. Schließe dieses Fenster, um weiterzuarbeiten.</p>'+link('login','Verwerfen und abmelden')))
 on('resumeUpload',()=>{
 panel('Zugang erneut prüfen','<p>Mit demselben Redaktionskonto fortsetzen.</p>'+btn('verified','Passkey simulieren'))
 on('verified',()=>{
 modal.close();$('#resumeUpload').disabled=true;$('#media').disabled=true
 const timer=setInterval(()=>{
 const progress=$('#transfer')
 progress.value+=5;$('#state').textContent='Upload · '+progress.value+' %'
 if(progress.value>=100){clearInterval(timer);$('#queue').innerHTML='<b>Entwurf synchronisiert · Demo</b>';$('#state').textContent='Vollständig · Keine Veröffentlichung';$('#resumeUpload').hidden=true}
 },140)
 })
 })
 }
}

