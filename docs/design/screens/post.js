const letters = {
  311: {
    title: 'Ein stiller Moment mit <em>Pirate</em>',
    short: 'Ein stiller Moment mit <em>Pirate</em>',
    story: 'Lange wusste niemand, warum es Pirate so schlecht ging. Dora fuhr mit ihm von Klinik zu Klinik. Nach einer zweiten Operation ging es ihm endlich besser.',
    caption: 'Pirate in Peristeri',
    description: 'Pirate schließt die Augen und schmiegt seinen Kopf in eine Hand.'
  },
  14: {
    title: '<em>Onkel</em> und die Kleinen',
    short: '<em>Onkel</em> ist für die Kleinen da',
    story: 'Wenn Piroska ein Kätzchen bei sich aufnimmt, ist Onkel gleich zur Stelle. Mit seiner ruhigen Art hilft er den Kleinen, bei ihr anzukommen.',
    caption: 'Onkel in Chania',
    description: 'Der rot getigerte Onkel zwischen blühenden Pflanzen.'
  },
  34: {
    title: 'Wie <em>Azhar</em> Vertrauen fand',
    short: '<em>Azhar</em> kommt näher',
    story: 'Als Azhar in der Kolonie auftauchte, hielt er sich noch fern. Mit den regelmäßigen Mahlzeiten kam er wieder zu Kräften. Und langsam fasste er Vertrauen.',
    caption: 'Azhar in Chania',
    description: 'Der rot getigerte Azhar blickt an der Kamera vorbei.'
  }
}
function seal(city){
 return `<svg class="seal" viewBox="0 0 174 114" aria-hidden="true">
 <g stroke-width="1.45">
 <circle cx="115" cy="57" r="52"/><circle cx="115" cy="57" r="47"/>
 <path d="M66 54 Q48 46 31 54 T1 54 M65 63 Q48 55 31 63 T1 63 M67 72 Q48 64 31 72 T1 72"/>
 <path d="M85 62h60m-59 6q7 4 14 0t14 0t14 0t14 0M94 61V45h42v16M90 44l25-10 25 10Z M99 47v12m8-12v12m8-12v12m8-12v12m8-12v12"/>
 </g><g fill="currentColor" stroke="none" text-anchor="middle" font-family="Nunito" font-weight="850" font-size="10" letter-spacing="2">
 <text x="115" y="28">${city}</text><text x="116" y="86">ΕΛΛΑΔΑ</text></g></svg>`
}
function renderPost(c){
 const letter=document.body.classList.contains('e')
 const entry=letters[c.id]
 const region=c.place
 const sender=region==='Kreta'?'Piroska':'Dora'
 const pager=letter?
 `<div class="pager">${details(c)}<button data-step="-1" aria-label="Vorheriger Brief">${icon('left')}</button><span>0${slide+1} / 03</span><button data-step="1" aria-label="Nächster Brief">${icon('arrow')}</button></div>`:
 `<div class="selector" aria-label="Postkarten"><span>Postkarten</span>${ordered.slice(0,3).map((cat,i)=>`<button data-slide="${i}" aria-pressed="${slide===i}" aria-label="Postkarte von ${cat.name}">${photo(cat)}<span>${cat.name}</span></button>`).join('')}</div>`
 $('#intro').innerHTML=`
 <div class="print">
   <div class="cover"><img src="${images[c.id]}" alt="${entry.description}" style="object-position:50% ${c.y}%">${like(c)}</div>
   <div class="legend">${entry.caption} ${icon('heart')}</div>
   ${seal(region.toUpperCase())}
 </div>
 <div class="feature">
   <h1 aria-live="polite">${letter?entry.title:entry.short}</h1>
   <p class="story">${entry.story}</p>
   ${letter?`<div class="from">Aus dem Alltag von ${sender} · ${region}</div>`:details(c)}
   <button class="action" data-sponsor="${c.id}">${icon('heart')} ${c.name} unterstützen</button>
   <small>${monthlyPrice} · Mit Fotos und Updates</small>
   ${letter?pager:''}
 </div>${letter?'':pager}`
}
