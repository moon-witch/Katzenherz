
const payOptions=()=>'<fieldset><legend>Zahlungsart</legend>'+['PayPal','TWINT'].map((m,i)=>`<label class="method"><input type="radio" name="via" value="${m}" ${i?'':'checked'}><b>${m}</b>${i?'Mit der App':'Mit dem Konto'}</label>`).join('')+'</fieldset>'
const payDemo=(what,total,via,done)=>{
 panel('Zahlung prüfen',`<p>${what}</p><h3>Einmalig CHF ${total} · ${via}</h3><small>Demo · Keine Abbuchung</small>`+btn('proceed','Weiter zu '+via)+btn('closePay','Ändern','more'))
 on('closePay',()=>modal.close())
 on('proceed',()=>{
  panel('Zahlung wird geprüft','<p>Bitte nicht erneut bezahlen. Wir warten auf die Rückmeldung.</p>'+btn('paid','Bestätigung simulieren')+btn('failed','Fehler simulieren','more'))
  on('failed',()=>panel('Zahlung fehlgeschlagen','<p>Keine Abbuchung. Deine Eingaben sind noch da.</p>'+btn('again','Erneut versuchen')))
  on('paid',()=>{modal.close();done()})
 })
}
document.addEventListener('click',e=>{if(e.target.id==='again')modal.close()})
const meter='<div class="meter"><div class="row"><strong>CHF 1’860</strong><span>von CHF 3’000</span></div><progress value="1860" max="3000" aria-label="Spendenstand"></progress><small>62 % erreicht · Bis 31. Januar 2027 · Beispiel</small></div>'
screens.campaign=()=>hero('Warme Plätze für <em>kalte Nächte</em>','Mit wetterfesten Schlafhäusern schützen wir die Katzen in Chania vor Wind und Regen.',meter+link('donate','Für Schlafhäuser spenden','action','&purpose=houses'),scenes[5],'Zusammen ist es wärmer')+prose('Wenn die Aktion endet','Wir zählen bestätigte Spenden abzüglich Rückzahlungen. Nach Abschluss nehmen wir keine weiteren Beiträge für diese Aktion an. Wir berichten hier, wie viele Häuser wir aufstellen konnten.',btn('closed','Abgeschlossene Aktion ansehen','more'))
screens.donate=()=>split(intro('Deine <em>Spende</em>','Einmalig, ohne Konto. Du entscheidest, wie viel du geben möchtest.')+printOf(scenes[5],'Kleine Pfoten auf Kreta')+link('campaign','Die Aktion kennenlernen'),form(select('Wofür möchtest du spenden?','purpose',['Verein · Wo es gerade fehlt','Schlafhäuser in Chania'])+'<div id="progress" hidden>'+meter+'</div>'+field('Betrag in CHF','amount','30','number','min="0.01" step="0.01" inputmode="decimal"')+payOptions()+'<small>Einmalige Zahlung · Kein Abo</small>','Spende prüfen')+link('contact','Du überweist schon? Schreib uns zuerst.'))
const recipientDemo={cat:51,months:3,start:'2026-12-25',from:'Lea',to:'Mia',message:'Für dich und all die kleinen Momente, die uns zum Lächeln bringen.',send:0}
const readGift=()=>JSON.parse(sessionStorage.getItem('kh-gift')||'null')||recipientDemo
function dates(g){
 const d=new Date(g.start+'T12:00:00')
 const end=new Date(d.getFullYear(),d.getMonth()+Number(g.months),1)
 end.setDate(Math.min(d.getDate(),new Date(end.getFullYear(),end.getMonth()+1,0).getDate())-1)
 return [d,end].map(v=>v.toLocaleDateString('de-CH')).join(' – ')
}
const cardFor=g=>`<div class="giftcard paperPanel">${printOf(images[g.cat],catFor(g.cat).name,catFor(g.cat).place)}<h2>Für ${textSafe(g.to)}</h2><p>${textSafe(g.message)}</p><b>Von ${textSafe(g.from)}</b><small>Deine Patenschaft für ${catFor(g.cat).name} · ${dates(g)}</small></div>`
const catOptions=[51,311,14,34,23]
screens.gift=()=>intro('Ein Geschenk mit <em>Herz</em>','CHF 15 pro Monat · Einmal im Voraus bezahlt · Keine Verlängerung')+split('<div id="cardPreview">'+cardFor(recipientDemo)+'</div>',form(select('Für welche Katze?','animal',catOptions.map(id=>catFor(id).name))+select('Laufzeit','months',[3,6,12].map(m=>m+' Monate · CHF '+m*15))+field('Beginn','start',recipientDemo.start,'date','min="2026-12-21"')+'<div class="pair">'+field('Von','from','Lea','text','maxlength="30"')+field('Für','to','Mia','text','maxlength="30"')+'</div>'+area('Dein Kartentext','message',recipientDemo.message)+select('Übergabe','send',['Selbst teilen · Keine E-Mail','E-Mail am Starttag'])+'<div id="delivery" hidden>'+field('E-Mail der beschenkten Person','receiver','','email','disabled')+'</div>'+payOptions(), 'Karte und Betrag prüfen'))
screens.claim=()=>{
 const g=readGift()
 return split(cardFor(g),intro('Willkommen, <em>'+textSafe(g.to)+'!</em>','Deine Einladung gilt vom '+dates(g)+'. Der Zeitraum bleibt auch bei späterer Annahme gleich. Du übernimmst keine Zahlungen.')+link('login','Anmelden und einlösen','action','&next=claim')+'<p>Private Beiträge sind erst ab dem Starttag sichtbar.</p>'+link('contact','Einladung funktioniert nicht?'))
}
const destination=['gift','claim','admin','saved','dashboard'].includes(params.get('next'))?params.get('next'):'dashboard'
screens.login=()=>split(printOf(shots[1],'Bei Dora in Athen','Athen'),intro('Willkommen bei <em>KatzenHerz</em>','Wir schicken dir einen einmaligen Code. Bei deinem ersten Besuch erstellen wir damit dein Konto.')+form(field('E-Mail-Adresse','email','lea@example.test','email','autocomplete="email"')+'<small>Designvorschau · Kein Versand</small>','Code anfordern')+link('login','Zugang für die Redaktion','more','&next=admin'))
function givingEvents(){
 if(view==='contact')submit(data=>{
 panel('Deine Nachricht','<p>'+textSafe(data.get('body'))+'</p>'+btn('sendContact','In der Demo senden'))
 on('sendContact',()=>panel('Danke für deine Nachricht','<p>Im Prototyp wurde nichts übermittelt.</p>'+link('home.html','Zur Startseite')))
 })
 on('closed',()=>panel('Aktion abgeschlossen','<p>Die Spendensammlung für Futter ist beendet. Vielen Dank für CHF 950.</p>'+link('donate','Dem Verein helfen')))
 if(view==='login')submit(data=>{
 panel('Code eingeben','<p>Für '+textSafe(data.get('email'))+'. Demo-Code <b>214365</b></p>'+form(field('E-Mail-Code','otp','','text','pattern="214365" maxlength="6" inputmode="numeric" autocomplete="one-time-code"'),'Anmelden')+btn('resend','Neuen Code anfordern','more'))
 on('resend',()=>$('#content p').textContent='Neuer Demo-Code · 214365')
 $('#content form').onsubmit=e=>{
 e.preventDefault()
 if(destination==='admin')return panel('Passkey bestätigen','<p>Bestätige deinen Zugang auf diesem Gerät oder nutze den zweiten registrierten Passkey.</p>'+link('admin.html','Passkey simulieren','action')+link('admin.html','Zweites Gerät simulieren'))
 if(destination==='claim'){
 const claimed=sessionStorage.getItem('kh-claimed')
 sessionStorage.setItem('kh-claimed','1')
 const g=readGift()
 return panel(claimed?'Schon eingelöst':'Geschenk angenommen','<p>'+catFor(g.cat).name+' · '+dates(g)+'</p>'+(g.start>'2026-12-21'?'<p>Deine privaten Beiträge erscheinen ab dem Starttag.</p>':link('timeline','Zum Verlauf','action','&cat='+g.cat))+link('home.html','Zur Startseite'))
 }
 location.href=destination==='dashboard'?'dashboard.html':hrefFor(destination)
 }
 })
 if(view==='donate'){
 const update=()=>$('#progress').hidden=!$('#purpose').selectedIndex
 $('#purpose').selectedIndex=params.has('purpose')?1:0
 $('#purpose').onchange=update;update()
 submit(data=>payDemo(data.get('purpose'),Number(data.get('amount')).toFixed(2),data.get('via'),()=>panel('Danke für deine Hilfe!','<p>Einmalige Spende bestätigt · CHF '+textSafe(data.get('amount'))+' · '+data.get('purpose')+'</p><small>Beispielbestätigung · Kein Konto erstellt</small>'+link('home.html','Zur Startseite'))))
 }
 if(view==='gift'){
 const read=()=>({cat:catOptions[$('#animal').selectedIndex],months:parseInt($('#months').value),start:$('#start').value||recipientDemo.start,from:$('#from').value,to:$('#to').value,message:$('#message').value,send:$('#send').selectedIndex})
 $('main form').oninput=()=>{
 const g=read();$('#delivery').hidden=$('#receiver').disabled=!g.send
 $('#cardPreview').innerHTML=cardFor(g)
 }
 submit(data=>{
 const g=read()
 panel('Deine Geschenkkarte',cardFor(g)+'<p>'+g.months+' Monate · Einmalig CHF '+g.months*15+' · '+(g.send?'Versand am Starttag an '+textSafe(data.get('receiver')):'Du teilst selbst')+'</p>'+btn('payGift','Zur Zahlung'))
 on('payGift',()=>payDemo('Geschenk für '+textSafe(g.to),g.months*15,data.get('via'),()=>{
 sessionStorage.setItem('kh-gift',JSON.stringify(g));sessionStorage.removeItem('kh-claimed')
 location.href=hrefFor('gifts','&paid=1')
 }))
 })
 }
}

