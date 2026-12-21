
const newlySponsored=JSON.parse(sessionStorage.getItem('kh-sponsor')||'null')
const paired=newlySponsored?[catFor(newlySponsored.id)]:[catFor(311),catFor(51)]
const chosen=group===2?current:params.has('cat')?current:paired[0]
const langChoices=['Deutsch','Deutsch (Schweiz)','English','Ελληνικά']
const privateTag='<span class="private">'+icon('lock')+' Nur für dich</span>'
const cancelled=c=>sessionStorage.getItem('kh-end-'+c.id)
const renew=c=>cancelled(c)?'Gekündigt · Zugang bis 20. Januar 2027':'Aktiv · CHF 15 pro Monat'
const catRow=c=>item(c.name,renew(c),link('timeline','Verlauf','more','&cat='+c.id),images[c.id])
screens.plans=()=>intro('Meine <em>Patenschaften</em>','Wähle eine Katze für ihre neuesten Fotos, Nachrichten und persönlichen Geschichten.')+cards(paired.map(c=>['timeline&cat='+c.id,c.name,renew(c),shots[c.id===51?4:0]]))+link('billing','Zahlungen und Kündigung')+link('stack.html','Weitere Katze kennenlernen')
screens.timeline=()=>{
 const c=chosen,u=updateFor(c)
 return intro('Zeit mit <em>'+c.name+'</em>',locationFor(c)+' · '+renew(c))+split('<small>21. Dezember 2026</small>'+updateCard(c,u)+'<small>29. November 2026</small>'+updateCard(c,{pic:null,title:'Ein ruhiger Sonntag',body:'Heute gab es nach dem Frühstück noch eine ausgiebige Pause. Wir schicken dir ein Foto von unserem Besuch.'}),box('<h2>Dein Austausch</h2>'+link('questions','Private Frage stellen','action','&cat='+c.id)+link('video','Videobericht','more','&cat='+c.id)+link('note','Persönliche Nachricht','more','&cat='+c.id)+link(pageLink('profile',c),'Öffentliches Profil'))+box('<h3>Meine Katzen</h3>'+paired.map(catRow).join('')))
}
screens.note=()=>split(printOf(images[chosen.id],chosen.name,chosen.place),intro('Liebe <em>Lea,</em>','')+privateTag+prose('Ein Gruß nur für dich','Danke für deine Nachricht zu '+chosen.name+'. Wir haben uns über deine lieben Worte gefreut. Beim nächsten Besuch nehmen wir uns wieder Zeit für ein Foto. Liebe Grüße vom Team!',link('questions','Privat antworten','action','&cat='+chosen.id)))
function thread(staff){
 const c=staff?catFor(311):chosen
 return intro((staff?'Frage von Lea zu ':'Meine Frage zu ')+'<em>'+c.name+'</em>','Nur zwischen Lea und dem Team · 20. Dezember 2026')+split(box('<div id="thread"><div class="speech"><b>Lea</b><p>Hat '+c.name+' einen Lieblingsplatz zum Schlafen?</p></div>'+(staff?'':'<div class="answer"><b>KatzenHerz</b><p>Ja, im Moment ist es '+(c.id===51?'die Wiese in der Sonne.':'der Korb am Fenster.')+'</p></div>')+'</div>')+form(area(staff?'Deine Antwort':'Deine Frage','message'),staff?'Antwort prüfen':'Privat senden'),printOf(images[c.id],c.name,c.place)+(staff?btn('resolve','Frage abschließen','more')+'<small>Geschützter Posteingang · Keine KI-Verarbeitung</small>':link('timeline','Zurück zum Verlauf','more','&cat='+c.id)))
}
screens.questions=()=>thread(false)
screens.saved=()=>{
 const favs=JSON.parse(sessionStorage.getItem('kh-favs')||'[]')
 return intro('Meine <em>Favoriten</em>','Deine Merkliste ist privat. Für Updates brauchst du eine aktive Patenschaft.')+(favs.length?cards(favs.map(id=>{const c=catFor(id);return [pageLink('profile',c),c.name,locationFor(c),images[id]]})):box('<span class="round">'+icon('heart')+'</span><h2>Hier ist noch Platz</h2><p>Tippe auf das Herz einer Katze, um sie später wiederzufinden.</p>'))+link('stack.html','Katzen entdecken','action')
}
screens.impact=()=>newlySponsored?intro('Deine <em>Hilfe</em>','Dezember 2026 · Bestätigte Beiträge')+box(item(paired[0].name,newlySponsored.via+' · 21. Dezember','CHF 15',images[paired[0].id])+link('billing','Zahlungen verwalten'))+link('work','Unsere Arbeit'):intro('Was du <em>mitträgst</em>','Dezember 2026 · Bestätigte Zahlungen abzüglich Rückerstattungen')+split(box('<h2>CHF 55</h2><p>Deine Unterstützung in diesem Monat</p>'+item('Pirate · PayPal','21. Dezember','CHF 15',images[311])+item('Cali · TWINT','21. Dezember','CHF 15',images[51])+item('Vereinsspende','12. Dezember','CHF 30')+item('Teilrückerstattung','15. Dezember','− CHF 5')+link('billing','Zahlungen verwalten')),printOf(scenes[5],'In Chania')+prose('Hilfe, die ankommt','Gemeinsam finanzieren wir unter anderem Futter und medizinische Betreuung. Deine Beiträge sind keiner einzelnen Ausgabe zugeordnet.',link('work','Mehr über die Arbeit')))
screens.gifts=()=>{
 const g=readGift()
 return split(cardFor(g),intro('Dein <em>Geschenk</em>',params.has('paid')?'Einmalige Zahlung bestätigt.':'Deine verschenkte Patenschaft')+box('<h2>'+catFor(g.cat).name+'</h2><strong>'+dates(g)+'</strong><p>CHF '+g.months*15+' einmalig · Keine Verlängerung</p><p id="giftStatus">'+(sessionStorage.getItem('kh-claimed')?'Eingelöst':g.send?'Einladung für den Starttag geplant':'Noch nicht eingelöst · Du teilst selbst')+'</p>'+btn('printCard','Karte als PDF drucken')+link('claim','Einladung ansehen')+(sessionStorage.getItem('kh-claimed')?'':btn('replaceInvite','Einladung ersetzen','more')))+link('gift','Weitere Patenschaft verschenken'))
}
screens.billing=()=>intro('Zahlungen & <em>Laufzeiten</em>','Jede Patenschaft lässt sich einzeln beenden.')+paired.map((c,i)=>box(item(c.name,renew(c),newlySponsored?.via||(i?'TWINT':'PayPal'),images[c.id])+(cancelled(c)?'<p>Keine weiteren Abbuchungen. Anschließend bleiben die Beiträge aus deiner bezahlten Zeit erhalten.</p>':'<p>Nächste Abbuchung · 21. Januar 2027 · CHF 15</p>'+btn('cancel'+c.id,'Patenschaft kündigen','more')+btn('revoke'+c.id,'Einzug widerrufen','more')))).join('')+link('impact','Bisherige Zahlungen')+link('retry','Beispiel für eine fehlgeschlagene Zahlung')
screens.retry=()=>split(intro('Zahlung <em>offen</em>','Die Abbuchung für Pirate am 21. Dezember um 09:00 Uhr ist fehlgeschlagen.')+printOf(shots[1],'Pirate','Athen'),form('<h2>CHF 15 nachholen</h2><p>Der volle Zugriff bleibt bis zum 28. Dezember, 09:00 Uhr. Danach siehst du nur Beiträge aus bezahlten Zeiträumen. Weitere Versuche verlängern die Frist nicht.</p>'+payOptions(),'Zahlung prüfen'))
screens.alerts=()=>intro('Deine <em>Nachrichten</em>','Du bestimmst, welche Neuigkeiten per E-Mail kommen.')+form(check('Fotos und Updates meiner Katzen','updatesOpt',true)+check('Antworten auf private Fragen','answersOpt',true)+select('Sprache der E-Mails','mailLang',langChoices)+'<p>Wichtige Hinweise zu Zahlungen und Kontosicherheit erhältst du weiterhin.</p>','Speichern')
screens.settings=()=>intro('Dein <em>Konto</em>','Angemeldet als lea@example.test')+split(form(field('Anzeigename','displayName','Lea')+select('Sprache der Website','language',langChoices)+'<small>Fehlende Übersetzungen zeigen wir als gekennzeichnetes deutsches Original.</small>','Speichern'),box('<h2>Schnellzugriff</h2>'+link('alerts','Benachrichtigungen')+link('saved','Favoriten')+link('install','App installieren')+link('login','Abmelden')))
function accountEvents(){
 on('printCard',()=>window.print())
 on('replaceInvite',()=>{panel('Einladung ersetzen?','<p>Die vorige Einladung wird ungültig. Die Laufzeit bleibt gleich.</p>'+btn('replace','Ersetzen'));on('replace',()=>{modal.close();$('#giftStatus').textContent='Neue Einladung vorbereitet · Demo'})})
 if(['questions','inbox'].includes(view)){
 submit(data=>{
 const send=()=>{
 modal.close()
 $('#thread').insertAdjacentHTML('beforeend',`<div class="${view==='inbox'?'answer':'speech'}"><b>${view==='inbox'?'KatzenHerz':'Lea'}</b><p>${textSafe(data.get('message'))}</p></div>`)
 $('#message').value='';flash('Demo · Nachricht ergänzt')
 }
 if(view==='questions')send()
 else{panel('Antwort an Lea','<p>'+textSafe(data.get('message'))+'</p><small>Privat · Nur Lea erhält diese Antwort.</small>'+btn('answer','Jetzt antworten'));on('answer',send)}
 })
 on('resolve',()=>{$('main form').hidden=true;$('#resolve').outerHTML='<p role="status">Abgeschlossen</p>'})
 }
 if(view==='billing')for(const c of paired)for(const mode of ['cancel','revoke'])on(mode+c.id,()=>{
 panel(c.name+' · '+(mode==='cancel'?'Kündigen?':'Einzug widerrufen?'),'<p>Dein Zugang endet am 20. Januar 2027. Weitere Zahlungen für '+c.name+' entfallen. Andere Patenschaften bleiben unverändert.</p>'+btn('end','Verbindlich bestätigen · Demo')+btn('keep','Zurück','more'))
 on('keep',()=>modal.close())
 on('end',()=>{sessionStorage.setItem('kh-end-'+c.id,'1');location.reload()})
 })
 if(view==='retry')submit(data=>payDemo('Offener Beitrag für Pirate',15,data.get('via'),()=>panel('Zahlung bestätigt','<p>Du hast wieder vollen Zugriff.</p>'+link('timeline','Zu Pirate'))))
 if(['alerts','settings'].includes(view)){
 const fields=[...document.querySelectorAll('main input,main select')]
 const values=JSON.parse(sessionStorage.getItem('kh-'+view)||'[]')
 const prop=f=>f.type==='checkbox'?'checked':'value'
 fields.forEach((f,i)=>{if(values[i]!=null)f[prop(f)]=values[i]})
 submit(()=>{sessionStorage.setItem('kh-'+view,JSON.stringify(fields.map(f=>f[prop(f)])));flash('Im Demo-Tab gespeichert')})
 }
}


screens.video=()=>{
 const c=chosen
 return intro('Ein Besuch bei <em>'+c.name+'</em>',locationFor(c)+' · 15. Dezember 2026 · Für Paten')+split('<div class="movie"><img src="'+images[c.id]+'" alt="Standbild von '+c.name+'"><span>'+icon('lock')+' Video · 0:18</span></div>',box('<h2>Ein ruhiger Moment</h2><p>Das Video ist in der Vorschau nicht verfügbar. Du kannst den Bericht als Text lesen.</p><details open><summary>Text zum Video</summary><p>00:00 · '+c.name+' liegt ganz ruhig da. Im Hintergrund sind leise Schritte zu hören.</p><p>00:10 · Eine Stimme sagt „Schau mal, wer heute zu Besuch ist!“</p></details>'+link('timeline','Zum Verlauf','more','&cat='+c.id)))
}

