
const locales=['Deutsch','Deutsch (Schweiz)','English','Ελληνικά']
const tasks=[311,51].map((id,i)=>{
 const animal=catFor(id),u=updates[id]
 const original=[u.title,u.body,i?'Cali liegt zwischen weißen Blumen.':'Pirate sitzt in seinem Korb vor einer roten Wand.']
 const en=i?['Among the daisies','Piroska found Cali in the flowers on her morning round. After breakfast Cali settled down there.','Cali nestled among white flowers.']:['A spot in the sun','Pirate discovered his basket by the window this morning. Dora says he slept there until noon.','Pirate sitting in his basket against a red wall.']
 const el=i?['Ανάμεσα στις μαργαρίτες','Στην πρωινή της βόλτα η Πιρόσκα βρήκε την Κάλι μέσα στα λουλούδια. Εκεί βολεύτηκε μετά το πρωινό της.','Η Κάλι ανάμεσα σε λευκά λουλούδια.']:['Μια θέση στον ήλιο','Ο Πειρατής ανακάλυψε το καλάθι του δίπλα στο παράθυρο σήμερα το πρωί. Η Ντόρα λέει ότι κοιμήθηκε εκεί μέχρι το μεσημέρι.','Ο Πειρατής στο καλάθι του μπροστά σε έναν κόκκινο τοίχο.']
 return {animal,versions:[original,original.map(v=>v.replaceAll('ß','ss')),en,el],approved:new Set(),rights:false,notes:[],draft:'',published:false}
})
let task=tasks.find(t=>t.animal.id===current.id)||tasks[0],offline=false,lang=0
const media=t=>t.file||shots[updates[t.animal.id].pic]
const list=()=>tasks.map((t,i)=>`<button class="animal" data-task="${i}" aria-pressed="${t===task}">${portrait(t.animal)}<span><b>${t.animal.name}</b>${t.published?'Veröffentlicht':t.queued?'Wartet auf Verbindung':'Privates Update'}</span></button>`).join('')
const status=()=>offline?'Offline': 'Online'
const brief=()=>tasks.filter(t=>!t.published).length
const selectLang=()=>`<label>Sprache<select id="locale">${locales.map((l,i)=>`<option value="${i}" ${lang===i?'selected':''}>${l} ${task.approved.has(i)?'✓':''}</option>`).join('')}</select></label>`
const context=()=>`<div class="meta">${icon('pin')} ${locationFor(task.animal)} · Nr. ${task.animal.id}</div>`
function chat(){
 modal.close()
 const c=task.animal,u=updates[c.id]
 $('header').innerHTML=logoLink+`<button id="switch">${icon('draft')} Aufgaben</button><button id="connection" aria-label="Verbindung umschalten · Demo">${status()}</button><a href="home.html">Zur Website ${icon('arrow')}</a>`
 main.innerHTML=`<aside><h2>Aufgaben</h2>${list()}<a href="site.html?view=tasks" class="more">Alle Aufgaben ${icon('arrow')}</a><small>${offline?'Offline · Nur in diesem Tab':'Demo · Keine Datenübertragung'}</small></aside>
 <section class="workspace"><div class="stream">
 <div class="assistant"><span class="round">${icon('paw')}</span><div><h1>Hallo, Pascale!</h1><p>${brief()===2?'Zwei Entwürfe warten auf deine Prüfung.':brief()?'Ein Entwurf wartet auf deine Prüfung.':'Alle Aufgaben sind erledigt.'}</p></div></div>
 ${offline?'<p role="status" class="notice">Offline · Entwürfe bleiben bis zum Neuladen in diesem Tab. Die Freigabe wartet.</p>':''}
 <div class="bubble">${c.id===311?'Schreib Pirates Paten, dass er heute bis mittags in seinem Korb am Fenster geschlafen hat.':'Erzähl Calis Paten von ihrem Frühstück zwischen den Blumen.'}</div>
 <div class="draftCard"><div class="row"><strong>${task.published?'Veröffentlicht':'Entwurf'} · ${c.name}</strong><span class="private">${icon('lock')} ${task.personal?'Nur Lea':'Für Paten'}</span></div>
 <div class="draftBody"><img src="${media(task)}" alt="${textSafe(task.versions[0][2])}"><div><h3>${textSafe(task.versions[0][0])}</h3><p>${textSafe(task.versions[0][1])}</p></div></div>
 <div class="row"><small>${task.queued?'Foto wartet auf Upload':task.published?'Demo · Keine E-Mails versendet':'1 Foto · 3 Übersetzungen'}</small><button class="action" id="review">${task.published?'Ergebnis ansehen':'Prüfen'} ${icon('arrow')}</button></div></div>
 ${task.notes.map(n=>'<div class="bubble">'+textSafe(n)+'</div><p>Als Notiz angefügt. Du kannst den Text in der Prüfung bearbeiten.</p>').join('')}
 </div>
 ${task.published?'':`<form class="composer"><input type="file" id="upload" hidden accept="image/*"><button type="button" aria-label="Foto ersetzen" id="photo">${icon('photo')}</button><textarea rows="1" aria-label="Notiz für ${c.name}" placeholder="Notiz zu ${c.name} …" required>${textSafe(task.draft)}</textarea><button class="action" aria-label="Notiz hinzufügen">${icon('send')}</button></form>`}</section>`
 $('#switch').onclick=()=>panel('Aufgaben',list()+'<a class="more" href="site.html?view=tasks">Alle Aufgaben und Redaktion</a>')
 $('#connection').onclick=()=>{
 if(!offline){offline=true;chat();return}
 panel('Verbindung wiederherstellen','<p>Identität vor dem Fortsetzen der Uploads erneut prüfen. Kein Entwurf wird veröffentlicht.</p><button class="action" id="resume">Anmeldung simulieren</button>')
 $('#resume').onclick=()=>{offline=false;tasks.forEach(t=>t.queued=false);chat();flash('Demo · Synchronisierung abgeschlossen')}
 }
 $('#review').onclick=()=>{lang=0;task.published?preview():review()}
 if(!task.published){
 $('.composer textarea').oninput=e=>task.draft=e.target.value
 $('.composer').onsubmit=e=>{e.preventDefault();if(!task.draft.trim())return;task.notes.push(task.draft);task.draft='';chat();$('.stream').scrollTop=$('.stream').scrollHeight}
 $('#photo').onclick=()=>$('#upload').click()
 $('#upload').onchange=e=>{
 const file=e.target.files[0];if(!file)return
 if(task.file)URL.revokeObjectURL(task.file)
 task.file=URL.createObjectURL(file);task.queued=offline;task.rights=false
 task.approved.clear();task.versions.forEach(v=>v[2]='');chat()
 flash(offline?'Foto wartet auf Verbindung':'Vorschau ersetzt · Alternativtexte ergänzen')
 }
 }
}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-task]')
 if(t){task=tasks[t.dataset.task];chat()}
})
function review(){
 const c=task.animal
 panel('Prüfung',`<strong>Privates Update für ${c.name}</strong>${context()}<small>Quelle · ${params.has('source')&&c.id===51?'Instagram IG-051':'Chat und Foto'}</small><label>Empfänger<select id="recipient"><option>Alle aktiven Paten</option><option ${task.personal?'selected':''}>Persönlich an Lea · Demo</option></select></label>
 ${task.notes.map(n=>'<p>'+textSafe(n)+'</p>').join('')}
 <img class="checkPic" src="${media(task)}" alt="">
 <div><label class="consent"><input type="checkbox" id="rights" ${task.rights?'checked':''}>Tier, Ort und Bildrechte geprüft</label></div>
 ${selectLang()}
 ${lang?'<details open><summary>Deutscher Ausgangstext</summary>'+task.versions[0].map(v=>'<p>'+textSafe(v)+'</p>').join('')+'</details>':''}
 ${['Titel','Text','Alternativtext'].map((l,i)=>`<label>${l}<textarea lang="${['de','de-CH','en','el'][lang]}" rows="${[1,4,2][i]}" data-field="${i}">${textSafe(task.versions[lang][i])}</textarea></label>`).join('')}
 <button class="more" id="accept">${icon('check')} Diese Fassung geprüft</button>
 <small id="count" role="status"></small><button class="action" id="preview">Zur Vorschau</button>`)
 const sync=()=>{
 $('#count').textContent=task.approved.size+' von 4 Fassungen geprüft.'+(!task.rights?' Bildrechte bestätigen.':'')+(offline?' Vorschau erst wieder online.':'')
 $('#preview').disabled=offline||task.approved.size!==4||!task.rights
 $('#accept').disabled=task.approved.has(lang)||!task.versions[lang].every(s=>s.trim())
 }
 $('#recipient').onchange=e=>{task.personal=!!e.target.selectedIndex;task.approved.clear();Array.from($('#locale').options).forEach((o,i)=>o.textContent=locales[i]);sync()}
 $('#rights').onchange=e=>{task.rights=e.target.checked;sync()}
 $('#locale').onchange=e=>{lang=+e.target.value;review()}
 document.querySelectorAll('[data-field]').forEach(t=>t.oninput=()=>{
 task.versions[lang][+t.dataset.field]=t.value
 if(lang)task.approved.delete(lang);else task.approved.clear()
 Array.from($('#locale').options).forEach((o,i)=>{if(!task.approved.has(i))o.textContent=locales[i]})
 sync()
 })
 $('#accept').onclick=()=>{
 task.approved.add(lang)
 const next=locales.findIndex((l,i)=>!task.approved.has(i))
 if(next>=0){lang=next;review()}else{sync();$('#locale').selectedOptions[0].textContent=locales[lang]+' ✓';$('#count').scrollIntoView()}
 }
 $('#preview').onclick=()=>preview()
 sync()
}
function preview(){
 const c=task.animal,[title,body,alt]=task.versions[lang]
 const done=task.published
 panel(done?'Ergebnis':'Vorschau',selectLang()+`<button class="more" id="jump">Zur Zusammenfassung ${icon('down')}</button>
 <section lang="${['de','de-CH','en','el'][lang]}"><h2>${['Neues von','Neues von','News from','Νέα από'][lang]} ${c.name}</h2>${updateCard(c,{title,body,alt,pic:updates[c.id].pic}).replace(shots[updates[c.id].pic],media(task)).replace('Für Paten',task.personal?'Nur für dich':['Für Paten','Für Paten','Sponsors','Ανάδοχοι'][lang])}</section>
 <div id="recap"><h3>Zusammenfassung</h3><p>Neuer Beitrag für ${c.name} · 1 Foto mit Alternativtext · 4 geprüfte Sprachfassungen</p><p>${task.personal?'Nur Lea erhält diese Nachricht · 1 E-Mail.':'Nur für die 3 aktiven Paten von '+c.name+'. 2 erhalten eine E-Mail, eine Person hat E-Mails deaktiviert.'}</p></div>
 ${done?'<p role="status">Demo · Veröffentlicht und Benachrichtigungen vorgemerkt. Kein Versand.</p><button class="action" data-do="close">Zum Chat</button>':'<small>Demo · Keine echte Veröffentlichung</small><button id="back">Zurück zur Prüfung</button><button class="action" id="publish">Jetzt veröffentlichen</button>'}`)
 $('#locale').onchange=e=>{lang=+e.target.value;preview()}
 $('#jump').onclick=()=>$('#recap').scrollIntoView()
 if(!done){
 $('#back').onclick=review
 $('#publish').onclick=()=>{
 if(offline||task.published||!task.rights||task.approved.size!==4)return
 task.published=true;chat();preview()
 }
 }
}
chat()

