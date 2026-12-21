const storyMode = document.body.classList.contains('c')
const postMode = document.body.classList.contains('post')
const dialog = $('dialog')
const query = $('input')
const sort = $('select')
const saved = new Set()
Object.assign(icons,{
  arrow:'M4 12h16m-7-7 7 7-7 7',
  left:'M20 12H4m7-7-7 7 7 7',
  sort:'M8 20V4L4 8m12-4v16l4-4',
  paw:'M5 10c-3 0-4-6-1-6s4 6 1 6ZM10 7C7 7 6 1 9 1s4 6 1 6ZM15 7c-3 0-2-6 1-6s2 6-1 6ZM20 11c-3 0-2-6 1-6s2 6-1 6ZM6 14q6-10 12 0c5 7-1 9-6 6-5 3-11 1-6-6Z',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  help:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M9 10a3 3 0 1 1 4 2.8q-1 .2-1 1.2m0 3v.1',
  gift:'M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C-2 9 7-4 12 9c14 0 5-13 0 0',
  check:'M4 12l5 5L20 6',
  smile:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M8 14q4 5 8 0M9 9v.4M15 9v.4'
})
const extra={
  311:'Pirate lebt seit 2022 bei Dora in Peristeri. Er kam mit 18 anderen Katzen zu ihr. Als es ihm schlechter ging, suchte sie lange nach der Ursache. Schließlich entdeckte ein Tierarzt eine Zyste am operierten Auge. Nach dem Eingriff berichtete Dora, dass es Pirate wieder gut ging.',
  14:'Onkel hieß früher Aljosha. Er ist der Bruder von Copper und Pepper. Bei Piroska sind immer wieder Kätzchen zu Gast, bis sie sich erholt haben. Genau für diese kleinen Gäste ist er der ruhige, liebevolle Onkel geworden.',
  34:'2022 tauchte Azhar in Blackys Kolonie auf. Er war geschwächt und sehr ängstlich. Regelmäßige Mahlzeiten halfen ihm, wieder zu Kräften zu kommen. Mit der Zeit fasste er Vertrauen. 2024 konnte Piroska ihn kastrieren lassen.',
  23:'Als Piroska Amber zur Kastration abholte, lebte sie an einem gefährlichen Ort. Piroska versuchte es zunächst mit Blackys Kolonie. Amber zog ein paar Meter weiter und fand bei Cali ihren Platz.',
  54:'Anfang 2023 tauchte Calimero bei Piroska auf. Die anderen Katzen brauchten eine Weile, um den Neuen zu akzeptieren. Weil er immer wieder Atemprobleme hat, bringt ihn Piroska regelmäßig zum Tierarzt.'
}
const lines={
  311:['Pirate fasst Vertrauen','Dora brachte Pirate von einer Klinik zur nächsten. Nach einer zweiten Operation ging es ihm endlich besser.','Ein Moment der Nähe nach einer langen Zeit in Behandlung.'],
  14:['Onkel ist für die Kleinen da','Wenn bei Piroska ein Kätzchen einzieht, ist Onkel gleich zur Stelle. Mit seiner ruhigen Art hilft er den Kleinen beim Ankommen.','Er kümmert sich um die Kleinsten, als wären es seine eigenen.'],
  34:['Azhar kam jeden Tag ein Stück näher','Anfangs hielt Azhar Abstand. Mit dem regelmäßigen Futter kehrten seine Kräfte zurück. Und langsam wuchs sein Vertrauen.','Aus einem scheuen Kater wurde ein vertrautes Gesicht.'],
  51:['','','Schon als kleines Kätzchen kämpfte Cali um ihr Leben.'],
  279:['','','Seit Piroska sie fand, ist Tipy richtig aufgeblüht.'],
  218:['','','Am liebsten streift er mit seinen Brüdern um Piroskas Haus.'],
  54:['','','Eines Tages stand er vor Piroskas Tür. Und blieb.'],
  23:['','','In Calis Kolonie hat Amber einen sicheren Ort gefunden.'],
  36:['','','Zwischen Arias Kolonie und Piroskas Haus ist er zu Hause.'],
  63:['','','Seine Geschichte beginnt in einer kleinen Kiste.'],
  99:['','','Diese ältere Katze ist mit Selena befreundet.']
}
const moods = [['Alle',[]],['Zutraulich',[14,279,311]],['Eher scheu',[34,23,99]],['Gesellig',[218,36,14,63]],['Ruhig',[14,51,54]]]
const names=['Unsere Katzen','Favoriten','Patenschaft','Über uns','Mein Bereich','Spenden']
const glyphs=['paw','heart','help','book','user','gift']
const links = ids=> ids.map(i=>'<button data-nav="'+i+'">'+icon(glyphs[i])+'<span>'+names[i]+'</span></button>').join('')
const logo='<a class="brand" href="#" aria-label="KatzenHerz, nach oben"><img src="../assets/website/branding/logo.png" alt="KatzenHerz"></a>'
$('header').innerHTML=logo+'<nav aria-label="Hauptmenü">'+links(storyMode?[0,2,3,1,4,5]:[0,1,2,3,4,5])+'</nav><button id="menu" aria-label="Menü">'+icon('menu')+'</button>'
$('#dock').innerHTML=links([0,1,5,4])
$('#close').innerHTML=icon('x')
$('.search').insertAdjacentHTML('afterbegin',icon('search'))
$('#filters').insertAdjacentHTML('afterbegin',icon('filter'))
$('.sort').insertAdjacentHTML('afterbegin',icon('sort'))
sort.innerHTML=['Empfohlen',...labels[4].slice(1)].map(v=>'<option>'+v+'</option>').join('')
const order=document.body.classList.contains('f')?[14,311,34,23,54,51,279,218,36,63,99]:storyMode?[311,14,34,51,54,23,279,218,36,63,99]:[23,14,54,311,51,34,279,218,36,63,99]
const get=id=>cats.find(c=>c.id===Number(id))
const ordered=order.map(get)
let slide=0, mood=0, filters=[0,0,0,0], favorites=false
const photo=c=>'<img alt="" style="object-position:50% '+c.y+'%" src="'+images[c.id]+'">'
const like=c=>'<button class="like" data-like="'+c.id+'" aria-label="'+c.name+' als Favorit" aria-pressed="'+saved.has(c.id)+'">'+icon('heart')+'</button>'
const place=c=>icon('pin')+(c.place==='Kreta'?'Chania, Kreta':'Peristeri, Athen')
const details=c=>'<button class="more" data-profile="'+c.id+'">Geschichte lesen '+icon('arrow')+'</button>'
function lead(){
 const c=ordered[slide]
 if(postMode){renderPost(c);return}
 if(!storyMode){
  $('#intro').innerHTML='<div><p class="eyebrow">Unsere Katzen</p><h1>Wer erobert dein <em>Herz?</em></h1><p>Lerne unsere Katzen in Griechenland kennen und begleite eine von ihnen für <strong>CHF 15 im Monat.</strong></p></div><button data-nav="2">'+icon('help')+' So funktioniert’s</button>'
  return
 }
 $('#intro').innerHTML='<div class="cover">'+photo(c)+like(c)+'<span>'+place(c)+'</span></div>'+
 '<div class="feature"><p class="eyebrow">Unsere Katzen &nbsp; / &nbsp; Im Mittelpunkt</p>'+
 '<h1 aria-live="polite">'+lines[c.id][0].replace(c.name,'<em>'+c.name+'</em>')+'</h1><p>'+lines[c.id][1]+'</p>'+
 '<button class="action" data-sponsor="'+c.id+'">'+icon('heart')+' '+c.name+' unterstützen</button>'+
 '<small>'+monthlyPrice+' · Mit persönlichen Updates</small>'+
 '<div class="pager">'+details(c)+'<button data-step="-1" aria-label="Vorherige Katze">'+icon('left')+'</button><span>0'+(slide+1)+' / 03</span><button data-step="1" aria-label="Nächste Katze">'+icon('arrow')+'</button></div></div>'
}
function card(c){
 const tag=c.need?'<span class="tag">'+c.need+'</span>':''
 return '<article><div class="portrait '+(c.colony?'colony':'')+'"><button data-profile="'+c.id+'" aria-label="'+c.name+' kennenlernen">'+photo(c)+'<span class="caption"><b>'+c.name+'</b><span>'+place(c)+'</span></span></button>'+like(c)+'</div><div class="text">'+tag+'<p>'+lines[c.id][2]+'</p><small>'+monthlyPrice+'</small><button class="more" data-sponsor="'+c.id+'">Patenschaft '+icon('arrow')+'</button></div></article>'
}
function match(f){
 const [sex,age,needs,city]=f
 const result=ordered.filter(c=>(!favorites||saved.has(c.id))&&(!mood||moods[mood][1].includes(c.id))
 &&c.name.toLowerCase().includes(query.value.trim().toLowerCase())
 &&(!sex||c.sex===labels[0][sex])&&(!age||c.age&&(age===1?c.age<=5:age===2?c.age<10&&c.age>=6:c.age>=10))
 &&(!needs||(needs===1?c.need&&!c.colony:c.colony))&&(!city||c.place===labels[3][city]))
 const o=sort.selectedIndex
 if(o)result.sort((a,b)=>o<3?a.name.localeCompare(b.name,'de')*(o===1?1:-1):a.age==null?1:b.age==null?-1:(a.age-b.age)*(o===3?1:-1))
 return result
}
function render(){
 let result=match(filters)
 const n=filters.filter(Boolean).length
 if(storyMode)$('#intro').hidden=favorites
 const initial=!n&&!favorites&&!query.value&&!sort.selectedIndex&&!mood
 $('#filters').innerHTML=icon('filter')+'Filter'+(n?' ('+n+')':'')
 if(!storyMode)$('#moods').innerHTML=moods.map(([label],i)=>'<button data-mood="'+i+'" aria-pressed="'+(i===mood)+'">'+label+'</button>').join('')
 if(initial&&storyMode)result=result.filter(c=>c!==ordered[slide])
 $('#clear').hidden=initial
 $('#summary span').textContent=(favorites?'Favoriten · ':initial&&storyMode?'Weitere Katzen · ':'')+result.length+(initial&&storyMode?'':result.length===1?' Katze':' Katzen')
 $('#results').innerHTML=result.map(card).join('')||'<p>'+(favorites&&!saved.size?'Mit dem Herz auf dem Foto merkst du dir eine Katze.':'Keine passenden Katzen gefunden. Versuche es mit weniger Filtern.')+'</p>'
 document.querySelectorAll('[data-nav="0"],[data-nav="1"]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.nav)===+favorites))
}
const explain='<h2>So funktioniert die Patenschaft</h2><p>Du wählst eine Katze und unterstützt sie mit CHF 15 pro Monat. Mehrere Menschen können dieselbe Katze begleiten. Ihre Namen bleiben privat.</p><p>In deinem Bereich findest du Fotos, Videos und Berichte. Du kannst dem Team privat schreiben und deine Patenschaft kündigen. Dein Zugang bleibt bis zum Ende des bezahlten Zeitraums bestehen.</p>'
$('#info').innerHTML=explain+'<button class="more" data-nav="0">Katzen entdecken '+icon('arrow')+'</button>'
function show(title,html){
 $('#content').innerHTML='<h2 id="dialogTitle">'+title+'</h2>'+html
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
 $('#close').focus({preventScroll:true})
}
const preview='<small>Designvorschau · Keine Anmeldung oder echte Zahlung</small>'
function sponsor(c){
 show('Patenschaft für '+c.name,'<div class="recipient">'+photo(c)+'<div>'+place(c)+'<strong>'+monthlyPrice+'</strong></div></div>'+
 '<p>Gemeinsam mit anderen Paten hilfst du bei Futter und medizinischer Versorgung. Du erhältst Zugang zu Fotos und Neuigkeiten von '+c.name+'.</p><p>Monatliche Zahlung per PayPal oder TWINT. Du kannst die Patenschaft in deinem Konto kündigen.</p>'+
 '<button class="action" data-next="'+c.id+'">Weiter zur Anmeldung</button>'+preview+'<button data-profile="'+c.id+'">Zur Geschichte</button>')
}
function reset(){
 filters.fill(0);mood=0;favorites=false;query.value='';sort.selectedIndex=0
}
function filterPanel(){
 show('Katzen filtern',labels.slice(0,4).map((opts,i)=>'<label>'+opts[0]+'<select>'+opts.map((t,j)=>'<option '+(filters[i]===j?'selected':'')+'>'+(j?t:'Alle')+'</option>').join('')+'</select></label>').join('')+'<button class="action" id="apply"></button><button id="undo">Filter zurücksetzen</button>')
 const selects=[...dialog.querySelectorAll('select')]
 function update(){const count=match(selects.map(s=>s.selectedIndex)).length;$('#apply').textContent=count+(count===1?' Katze':' Katzen')+' anzeigen'}
 selects.forEach(s=>s.onchange=update)
 $('#undo').onclick=()=>{selects.forEach(s=>s.selectedIndex=0);update()}
 $('#apply').onclick=()=>{filters=selects.map(s=>s.selectedIndex);dialog.close();render()}
 update()
}
query.oninput=sort.onchange=render
document.addEventListener('click',e=>{
 const t=e.target.closest('button')
 if(!t)return
 const d=t.dataset
 if(t.id==='menu')show('Menü','<nav>'+links([0,1,2,3,4,5])+'</nav>')
 if(t.id==='filters')filterPanel()
 if(t.id==='close')dialog.close()
 if(t.id==='clear'){reset();render();query.focus()}
 if(d.slide){
  slide=Number(d.slide);lead();render()
  $('[data-slide="'+slide+'"]').focus({preventScroll:true})
 }
 if(d.step){slide=(slide+Number(d.step)+3)%3;lead();render();$('[data-step="'+d.step+'"]').focus({preventScroll:true})}
 if(d.like){
  const id=Number(d.like)
  if(saved.has(id))saved.delete(id);else saved.add(id)
  document.querySelectorAll('[data-like="'+id+'"]').forEach(el=>el.setAttribute('aria-pressed',saved.has(id)))
  if(favorites)render()
 }
 if(d.mood){mood=Number(d.mood);render();$('[data-mood="'+mood+'"]').focus({preventScroll:true})}
 if(d.nav){
  const i=Number(d.nav)
  if(i<2){dialog.close();reset();favorites=i===1;render();$(i?'#gallery':'main').scrollIntoView()}
  if(i===2)show('Patenschaft',explain+'<button class="action" data-nav="0">Katzen entdecken</button>')
  if(i===3)show('Über KatzenHerz','<p>In Chania versorgt Piroska Katzen in mehreren Kolonien. In Peristeri bei Athen kümmert sich Dora auch um chronisch kranke Katzen. Pascale koordiniert die Hilfe aus der Schweiz.</p><button data-nav="2">Wie kann ich helfen?</button>')
  if(i===4)show('Mein Bereich','<p>Hier findest du später die neuesten Geschichten deiner Patenkatzen und verwaltest deine Beiträge.</p>'+preview)
  if(i===5)show('Einmal spenden','<p>Du kannst KatzenHerz einmalig und ohne Konto über PayPal oder TWINT unterstützen.</p>'+preview)
 }
 if(d.profile){
  const c=get(d.profile)
  show(c.name,'<div class="storyphoto">'+photo(c)+'</div><div>'+place(c)+' · '+(c.age?c.age+' Jahre':'Alter unbekannt')+'</div><p>'+(extra[c.id]||c.story)+'</p><button class="action" data-sponsor="'+c.id+'">Patenschaft für CHF 15 pro Monat</button>')
 }
 if(d.sponsor)sponsor(get(d.sponsor))
 if(d.next)show('Anmelden für '+get(d.next).name,'<p>Patenschaft · '+monthlyPrice+'</p><p>Vor der Zahlung meldest du dich mit einem E-Mail-Code an. In dieser Vorschau endet der Ablauf hier.</p><button data-sponsor="'+d.next+'">Zurück zur Patenschaft</button>'+preview)
})
lead();render()
