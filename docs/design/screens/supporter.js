const page=document.body.classList[2]
const cat=current
const go=(c,title='Patenschaft übernehmen')=>`<a class="action" href="${pageLink('checkout',c)}&login=1">${icon('heart')}${title}</a>`
const pageTitle=(href,text)=>`<a class="back" href="${href}">${icon('left')}${text}</a>`
const nameOf=c=>c.colony?'Schwarze Katze':c.name
const about=c=>`<span class="meta">${icon('pin')}${locationFor(c)}</span>`
const panelPhoto=(num,caption,alt)=>`<figure class="printPhoto"><img src="${shots[num]}" alt="${alt}"><figcaption>${caption} ${icon('heart')}</figcaption></figure>`
const next=(href,title)=>`<a class="more" href="${href}">${title} ${icon('arrow')}</a>`
function home(){
 main.innerHTML=`
 <section class="welcome paperPanel">
 <div class="collage">${panelPhoto(4,'Cali','Cali zwischen weißen Blüten')}${panelPhoto(19,'Amber','Amber blickt vor den Dächern Chanias in die Kamera')}${seal('Kreta')}</div>
 <div class="opening"><h1>Ein Platz in<br> deinem <em>Herzen.</em></h1>
 <p>Auf den Straßen Griechenlands leben Katzen wie Amber und Cali. Mit einer Patenschaft für CHF 15 im Monat hilfst du uns, sie zu versorgen.</p>
 <a href="stack.html" class="action">Unsere Katzen kennenlernen ${icon('arrow')}</a>
 <button class="more" data-do="donate">${icon('heart')} Einmal spenden</button></div>
 </section>
 <section class="mission" id="help"><h2>Was deine Hilfe möglich macht</h2>
 <div class="thirds">${[['bowl','Volle Näpfe','Piroska und Dora bringen jeden Tag Futter zu den Katzen in ihren Kolonien.'],['care','Medizinische Hilfe','Wir finanzieren Kastrationen und helfen, wenn eine Katze krank oder verletzt ist.'],['mail','Nähe trotz Entfernung','Als Patin oder Pate erfährst du mit Fotos und persönlichen Berichten, wie es deiner Katze geht.']].map(([i,t,s])=>`<div><span class="round">${icon(i)}</span><div><h3>${t}</h3><p>${s}</p></div></div>`).join('')}</div>
 </section>
 <section class="spaced"><div class="row"><h2>Drei Geschichten zum Kennenlernen</h2>${next('stack.html','Alle Katzen')}</div><div class="thirds">${[311,14,34].map(id=>{const c=catFor(id);return `<a class="teaser" href="${pageLink('profile',c)}">${portrait(c)}<span><em>${c.name}</em>${icon('arrow')}</span>${letters[id].short.replace(/<\/?em>/g,'')}</a>`}).join('')}</div></section>
 <section id="team" class="paperPanel team"><h2>Von der Schweiz bis nach Griechenland</h2><p>In Chania auf Kreta betreut Piroska mehrere Katzenkolonien. In Peristeri bei Athen gibt Dora auch chronisch kranken Katzen einen sicheren Platz. Pascale koordiniert von der Schweiz aus die Patenschaften und Spenden.</p>${next('stack.html','Unsere Katzen entdecken')}</section>`
 if(location.hash)requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView())
}
const albums={311:[0,1,2],51:[6,4,3,5],14:[8,7,10],34:[11,12,15],23:[19,16,17,18],54:[25,23],279:[29,27,28,30]}
const archive=albums[cat.id]||[]
const lede=cat.id===311?'Als Pirate 2022 zu Dora kam, gehörte er zu einer Gruppe von 19 Katzen. Heute sind es die stillen Momente, in denen er den Kopf in ihre Hand legt, die uns besonders berühren.':cat.story
function profile(){
 const sources=archive.length?archive.map(n=>shots[n]):[images[cat.id]]
 main.innerHTML=pageTitle('stack.html','Unsere Katzen')+`
 <section class="profileTop">
 <div class="photos">
 <div class="pinned"><img id="big" alt="${cat.name}" src="${sources[0]}"><button class="like" id="saveCat" aria-label="${cat.name} als Favorit" aria-pressed="false">${icon('heart')}</button><div class="captionLine">${cat.name} in ${cat.place==='Kreta'?'Chania':'Peristeri'} ${icon('heart')}</div>${seal(cat.place)}</div>
 ${sources.length>1?`<div class="strip">${sources.map((s,i)=>`<button data-shot="${i}" aria-label="Foto ${i+1} von ${cat.name}" aria-pressed="${i===0}"><img src="${s}" alt=""></button>`).join('')}</div>`:''}</div>
 <div class="bio"><a class="action jumpPay" href="#offer" aria-label="Zur Patenschaft für CHF 15 pro Monat">${icon('heart')} CHF 15 pro Monat</a><h1><em>${nameOf(cat)}</em></h1>
 <div class="factsLine">${about(cat)}<span>${cat.sex} · ${cat.age?cat.age+' Jahre':'Alter unbekannt'}</span>${cat.need?'<span class="need">'+cat.need+'</span>':''}</div>
 <p>${lede}</p><a class="more" href="#story">Ganze Geschichte lesen ${icon('down')}</a>
 <div class="offerBox" id="offer"><h2>${monthlyPrice}</h2><p>Du hilfst bei Futter und Tierarztkosten. Mehrere Menschen können ${cat.colony?'diese Katze':cat.name} gemeinsam unterstützen.</p>
 <ul><li>${icon('photo')} Persönliche Fotos und Updates</li><li>${icon('chat')} Private Fragen an das Team</li></ul>
 ${go(cat)}<small>Monatlich kündbar · PayPal oder TWINT</small></div>
 <a class="more" href="site.html?view=login&next=gift">Patenschaft verschenken</a> · <button class="more" data-do="donate">Einmal spenden</button></div>
 </section>
 <section class="reading" id="story"><h2>Die Geschichte von ${cat.name}</h2><p>${letters[cat.id]?.story||cat.story}</p>
 ${cat.id===311?'<p>Eine Zyste im operierten Auge hatte Pirate zu schaffen gemacht. Dora blieb an seiner Seite, bis die Ursache gefunden war. Heute lebt er bei ihr in der Katzenwohnung in Peristeri.</p><div class="paperPanel"><strong>Öffentliche Neuigkeit · 21. Oktober 2025</strong><p>Dora berichtet, dass es Pirate nach dem Eingriff wieder gut geht.</p></div>':''}
 ${go(cat,'Patenschaft für CHF 15 im Monat')}</section>`
 document.querySelectorAll('[data-shot]').forEach((el,i)=>el.onclick=()=>{
  $('#big').src=sources[i];document.querySelectorAll('[data-shot]').forEach(t=>t.setAttribute('aria-pressed',el===t))
 })
 const fav=$('#saveCat')
 const stored=()=>JSON.parse(sessionStorage.getItem('kh-favs')||'[]')
 fav.setAttribute('aria-pressed',stored().includes(cat.id))
 fav.onclick=()=>{
  const selected=new Set(stored());if(selected.has(cat.id))selected.delete(cat.id);else selected.add(cat.id)
  sessionStorage.setItem('kh-favs',JSON.stringify([...selected]));fav.setAttribute('aria-pressed',selected.has(cat.id))
  flash(selected.has(cat.id)?'Als Favorit gespeichert · Demo':'Aus Favoriten entfernt')
 }
}

function checkout(){
 main.innerHTML=pageTitle(pageLink('profile',cat),'Zurück zu '+cat.name)+`
 <div class="payGrid"><section class="summary paperPanel">
 <div class="pinned"><img src="${images[cat.id]}" alt="${cat.name}"><div class="captionLine">Für ${cat.name} ${icon('heart')}</div>${seal(cat.place)}</div>
 <div><h2>CHF 15 pro Monat</h2><p>Für Futter und medizinische Hilfe. Du kannst ${cat.name} gemeinsam mit anderen Paten unterstützen.</p>
 <small>Monatlich kündbar in „Mein Bereich“</small></div></section>
 <section id="payment" aria-live="polite"></section></div>`
 const pay=$('#payment')
 const account='lea@example.test'
 function showForm(){
 pay.innerHTML=`<h1>Deine Patenschaft</h1>
 <div class="meta">${icon('user')} ${account}</div>
 <form><fieldset><legend>Wie möchtest du bezahlen?</legend>
 ${['PayPal','TWINT'].map((m,i)=>`<label class="method"><input type="radio" name="method" value="${m}" ${i?'':'checked'}><b>${m}</b>${i?'Mit der App':'Mit deinem Konto'}</label>`).join('')}</fieldset>
 <div class="row"><strong>Heute fällig</strong><strong>CHF 15</strong></div>
 <p>Danach jeweils am 21. des Monats, erstmals am 21. Januar 2027.</p>
 <label class="consent"><input type="checkbox" required>Ich erlaube die monatliche Abbuchung von CHF 15 bis zu meiner Kündigung.</label>
 <button class="action">${icon('lock')}<span>Weiter zu PayPal</span></button>
 <small>Demo · Keine echte Abbuchung</small></form>`
 const form=pay.querySelector('form')
 form.onchange=()=>form.querySelector('button span').textContent='Weiter zu '+form.elements.method.value
 form.onsubmit=e=>{
 e.preventDefault()
 const method=form.elements.method.value
 pay.innerHTML=`<span class="round">${icon('calendar')}</span><h1>Zahlung wird geprüft</h1><p>Wir warten auf die Bestätigung von ${method}. Deine Patenschaft ist noch nicht aktiv. Bitte zahle kein zweites Mal.</p><small>Demo · Rückmeldung simulieren</small><button class="action" id="confirm">Zahlung bestätigt</button><button class="more" id="fail">Zahlung fehlgeschlagen</button>`
 $('#fail').onclick=()=>{showForm();pay.insertAdjacentHTML('afterbegin','<strong role="alert">Zahlung fehlgeschlagen. Bitte erneut versuchen.</strong>')}
 $('#confirm').onclick=()=>{sessionStorage.setItem('kh-sponsor',JSON.stringify({id:cat.id,via:method}));sessionStorage.removeItem('kh-end-'+cat.id);pay.innerHTML=`<span class="round">${icon('check')}</span><h1>Danke, <em>Lea!</em></h1><p>Deine Patenschaft für ${cat.name} ist aktiv. Die nächsten CHF 15 werden am 21. Januar 2027 über ${method} abgebucht.</p><a class="action" href="${pageLink('dashboard',cat)}&via=${method}">Zu meinem Bereich ${icon('arrow')}</a>${next(pageLink('dashboard',cat)+'&via='+method+'#manage','Patenschaft verwalten')}`}
 }
 }
 if(!params.has('login'))return showForm()
 pay.innerHTML=`<h1>Dein Zugang für <em>${cat.name}</em></h1><p>Melde dich vor der Zahlung an. Beim ersten Mal erstellen wir dein Konto für persönliche Updates.</p><label>E-Mail-Adresse<input readonly value="${account}"></label><button class="action">E-Mail-Code anfordern</button><small>Beispielkonto · Kein E-Mail-Versand</small>`
 pay.querySelector('button').onclick=()=>{
 pay.innerHTML=`<h1>Fast geschafft</h1><p>Gib den Code für ${account} ein. Der Demo-Code ist <strong>214365</strong>.</p><form><label>E-Mail-Code<input required inputmode="numeric" pattern="214365" maxlength="6" autocomplete="one-time-code"></label><button class="action">Anmelden und weiter</button></form>`
 pay.querySelector('form').onsubmit=e=>{e.preventDefault();showForm()}
 }
}
function dashboard(){
 const latest=JSON.parse(sessionStorage.getItem('kh-sponsor')||'null')
 const group=latest?[catFor(latest.id)]:[cat,catFor(cat.id===51?311:51)]
 const activeCount=group.filter(c=>!sessionStorage.getItem('kh-end-'+c.id)).length
 
 const line=c=>`${portrait(c)}<span><b>${c.name}</b>${locationFor(c)}</span>`
 main.innerHTML=`<div class="row greeting"><div><h1>Schön, dass du da bist, <em>Lea!</em></h1><p>${group.length===1?'Du begleitest jetzt '+group[0].name+'.':'Du begleitest zwei Katzen in Griechenland.'}</p></div><a href="site.html?view=settings" id="prefs" aria-label="Einstellungen">${icon('settings')}<span>Einstellungen</span></a></div>
 <div class="dashGrid"><aside><h2>Meine Patenschaften</h2>
 ${group.map(c=>`<button class="animal" data-cat="${c.id}">${line(c)}${icon('arrow')}</button>`).join('')}
 <a class="more" href="site.html?view=plans">Patenschaften verwalten ${icon('arrow')}</a></aside>
 <section id="news" aria-live="polite"></section>
 <section class="paperPanel impact"><span class="round">${icon('heart')}</span><h2>Deine Hilfe</h2><p>${activeCount?'Mit <strong>CHF '+activeCount*15+' im Monat</strong> hilfst du uns, Futter und Tierarztbesuche zu finanzieren.':'Alle Patenschaften sind zum Ende der bezahlten Zeit gekündigt.'}</p><a href="site.html?view=impact" class="more">Zahlungen ansehen ${icon('arrow')}</a></section></div>`
 function select(c){
 
 document.querySelectorAll('[data-cat]').forEach(t=>t.setAttribute('aria-pressed',+t.dataset.cat===c.id))
 $('#news').innerHTML=`<div class="row"><h2>Neues von ${c.name}</h2><small>Heute · 10:14</small></div>${updateCard(c,updateFor(c))}<div class="row"><button id="ask" class="action">${icon('chat')} Privat fragen</button>${next('site.html?view=timeline&cat='+c.id,'Zum Verlauf')}</div>`
 $('#ask').onclick=()=>location.href='site.html?view=questions&cat='+c.id
 }
 select(group[0])
 document.querySelectorAll('[data-cat]').forEach(t=>t.onclick=()=>select(catFor(t.dataset.cat)))
 if(location.hash==='#manage')location.replace('site.html?view=billing')
}
publicHeader()
;({home,profile,checkout,dashboard})[page]()

