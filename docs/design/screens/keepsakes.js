// Alternate presentations of the same three featured stories.
const journal = document.body.classList.contains('g')
const olive = `<svg class="olive" aria-hidden="true" viewBox="0 0 170 260">
<defs>
<g id="leaf"><path fill="currentColor" stroke="none" d="M0 0Q-16-24 6-62 Q17-25 0 0"/><path d="M0 0Q1-24 6-58" fill="none" stroke="#fff9dc" stroke-width="1"/></g>
<g id="berry" stroke="none"><ellipse rx="7" ry="11" fill="#424f3b"/><ellipse cx="-2" cy="-2" rx="2" ry="5" fill="#77805a"/></g>
</defs>
<g stroke="#7b7752" stroke-width="2.1"><path d="M18 254C54 214 63 81 140 32M59 157Q65 112 39 73M54 174Q89 145 121 140M88 94L132 75M39 214L28 181"/></g>
<g color="#879369"><use href="#leaf" transform="translate(43,211) rotate(-23)"/><use href="#leaf" transform="translate(60,154) rotate(-45)"/><use href="#leaf" transform="translate(112,60) rotate(-9)"/><use href="#leaf" transform="translate(54,174) rotate(33)"/><use href="#leaf" transform="translate(52,106) rotate(-32)"/></g>
<g color="#50684c"><use href="#leaf" transform="translate(81,107) rotate(-8)"/><use href="#leaf" transform="translate(91,91) rotate(64)"/><use href="#leaf" transform="translate(112,60) rotate(43)"/><use href="#leaf" transform="translate(38,215) rotate(55)"/><use href="#leaf" transform="translate(85,152) rotate(76)"/></g>
<use href="#berry" transform="translate(96,146) rotate(55)"/><use href="#berry" transform="translate(108,158) rotate(74)"/><use href="#berry" transform="translate(45,99) rotate(-26)"/><use href="#berry" transform="translate(86,87) rotate(16)"/>
</svg>`
const sleeping = `<svg class="nap" viewBox="0 0 174 72" aria-hidden="true"><g stroke-width="2.4">
<path d="M28 52Q16 46 18 32L13 7Q28 11 35 20Q42 18 54 20L70 7L68 30Q77 50 53 53C49 56 33 54 28 52ZM70 30C98-3 166 4 155 44Q152 55 142 58M15 61Q65 59 83 63C107 67 155 66 155 51C155 36 109 52 99 53C76 55 81 43 90 43M27 33Q31 39 36 34M50 34Q54 39 58 33M40 39L44 41L47 39ZM44 41L43 44M11 40L23 42M10 48L24 45M61 42L77 39M61 45L75 48M100 18l6 8M111 15l4 7M86 10l5-7m0 7 6-3"/>
</g></svg>`
if(journal)$('#tools').insertAdjacentHTML('afterbegin',sleeping)
const route = `<svg class="route" viewBox="0 0 300 154" aria-hidden="true"><path stroke-dasharray="4 6" d="M4 139C98 162 157 39 102 59C70 73 152 160 238 48"/><path d="M195 42L290 6 246 77 236 52 271 18 226 47Z M236 52L224 69 226 47"/></svg>`
const imprint=`<svg class="imprint" viewBox="0 0 80 82" aria-hidden="true"><path fill="currentColor" d="M14 12Q26 4 39 5T69 16Q76 26 74 42T60 70Q47 75 29 73T8 53Q1 39 6 27Z"/><circle cx="40" cy="40" r="28" stroke="#ffe8be" stroke-width="1.2"/><path stroke="#ffe8be" stroke-width="2" d="M40 54Q19 37 28 30Q35 24 40 33Q45 24 52 30Q61 37 40 54Z"/></svg>`
function renderPost(c){
 const story=letters[c.id]
 const athens=c.id===311
 const town=athens?'Peristeri':'Chania'
 const volunteer=athens?'Dora':'Piroska'
 const title=({311:'Ein stiller Moment <br>mit <em>Pirate</em>',14:'<em>Onkel</em> und die Kleinen',34:'Wie <em>Azhar</em> Vertrauen fand'})[c.id]
 const image=`<img class="mainshot" src="${images[c.id]}" alt="${story.description}" style="object-position:50% ${athens?59:c.y}%">`
 const portrait=journal?
 `<div class="page leftpage">
  <div class="bookmark">${icon('paw')}</div>
  <div class="mount">${image}${like(c)}<div class="label">${story.caption} ${icon('heart')}</div></div>
  ${olive}${seal(c.place.toUpperCase())}</div>`:
 `<div class="mailart">
  <div class="flap"></div>
  <div class="stamp"><div class="picture">${image}${like(c)}</div><div class="label">${story.caption}</div></div>
  ${route}${seal(c.place.toUpperCase())}${imprint}
 </div>`
 const byline=journal?`<span class="byline">Aus ${volunteer}s Alltag in ${town}</span>`:`<span class="byline">${icon('pin')} ${town}, ${c.place} · Bei ${volunteer}</span>`
 const action=`<button class="action" data-sponsor="${c.id}">${icon('heart')}${c.name} unterstützen</button><small>${monthlyPrice} · Mit Fotos und Updates</small>`
 const nav=journal?
 `<div class="turn"><button data-step="-1" aria-label="Vorige Seite">${icon('left')}</button>Seite ${slide+1} von 3<button data-step="1" aria-label="Nächste Seite">${icon('arrow')}</button></div>`:
 `<div class="stamps" role="group" aria-label="Weitere Briefe">${ordered.slice(0,3).map((cat,i)=>`<button data-slide="${i}" aria-label="Post von ${cat.name}" aria-pressed="${slide===i}">${photo(cat)}<span>${cat.name}</span></button>`).join('')}</div>`
 $('#intro').innerHTML=portrait+`
 <div class="page writing">
 <h1 aria-live="polite">${title}</h1>
 ${journal?'':byline}
 <p>${story.story}</p>
 ${journal?byline:''}
 <div class="offer">${action}</div>
 <div class="ending">${details(c)}${nav}</div>
 </div>`
}
