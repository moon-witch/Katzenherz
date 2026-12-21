const motionOff = matchMedia('(prefers-reduced-motion: reduce)')
const positionOf = i => ['front','right','left'][(i-slide+3)%3]
const titleFor = id => ({
  311:'Ein stiller Moment mit <em>Pirate</em>',
  14:'<em>Onkel</em> und die Kleinen',
  34:'Wie <em>Azhar</em> Vertrauen fand'
})[id]

const wide = matchMedia('(min-width:761px)')
const story = cat => `
 <h1>${titleFor(cat.id)}</h1>
 <p>${letters[cat.id].story}</p>
 <div class="sender">Aus dem Alltag von ${cat.place==='Kreta'?'Piroska auf Kreta':'Dora in Athen'}</div>`
const offer = cat => `
 <div class="support">
  <button class="action" data-sponsor="${cat.id}">${icon('heart')}${cat.name} unterstützen</button>
  <small><strong>${monthlyPrice}</strong> · Mit Fotos und Updates</small>
 </div>
 <div class="read">${details(cat)}${like(cat)}</div>`

function renderPost(){
 const trio=ordered.slice(0,3)
 $('#intro').innerHTML=`
 <section class="album" aria-label="Katzen im Mittelpunkt" aria-roledescription="Karussell">
   <div class="deck">
   ${trio.map((cat,i)=>`<div class="printCard" data-side="${positionOf(i)}">
    <button class="photoButton" data-index="${i}">
     <span class="paper">
      <img draggable="false" alt="${letters[cat.id].description}" src="${images[cat.id]}" style="object-position:50% ${cat.id===311?59:cat.y}%">
      <span class="signature">${letters[cat.id].caption} ${icon('heart')}</span>
      ${seal(cat.place)}
     </span>
    </button>
    <div class="letter"><div class="storyText">${story(cat)}</div>
     <p class="impact">Deine Patenschaft hilft bei Futter und Tierarztkosten.</p>
     ${offer(cat)}
    </div>
   </div>`).join('')}
   </div>
   <div class="chooser">
    <button data-turn="-1" aria-label="Vorherige Karte">${icon('left')}</button>
    ${trio.map((cat,i)=>`<button class="pick" data-pick="${i}" aria-label="Karte ${i+1} von 3, ${cat.name}">${photo(cat)}<span>${cat.name}</span></button>`).join('')}
    <button data-turn="1" aria-label="Nächste Karte">${icon('arrow')}</button>
   </div>
   <div class="gesture">${icon('left')} <span class="mouse">Karte ziehen oder anklicken</span><span class="touch">Wischen oder Karte antippen</span> ${icon('arrow')}</div>
 </section>
 <div class="letter compact"><div class="copyArea"></div></div>`
 const deck=$('.deck')
 const cards=[...deck.querySelectorAll('.printCard')]
 const album=$('.album')
 let drag=null, ignoreClick=false
 function sync(){
  const cat=trio[slide]
  cards.forEach((card,i)=>{
   const current=slide===i
   card.dataset.side=positionOf(i)
   card.querySelector('.letter').inert=!current
   card.querySelector('.photoButton').tabIndex=current?0:-1
   card.querySelector('.photoButton').setAttribute('aria-label',current?'Geschichte von '+cat.name+' lesen':trio[i].name+' nach vorne holen')
   album.querySelectorAll('.pick')[i].setAttribute('aria-pressed',String(current))
  })
  $('.copyArea').innerHTML=`<div class="storyText">${trio.map((item,i)=>`<div class="leaf" aria-hidden="${i!==slide}">${story(item)}</div>`).join('')}</div>${offer(cat)}`
  $('.announcement').textContent='Karte '+(slide+1)+' von 3. '+cat.name+'. '+letters[cat.id].story
 }
 const status=document.createElement('span')
 status.className='announcement'
 status.setAttribute('role','status')
 status.setAttribute('aria-atomic','true')
 album.append(status)
 sync()
 function turn(to){
  if(drag||slide===to)return
  const moveFocus=deck.contains(document.activeElement)
  const from=slide
  const dir=to===(slide+1)%3?1:-1
  const start=cards.map(card=>getComputedStyle(card).transform)
  for(const card of cards){
   card.getAnimations().forEach(a=>a.cancel())
   card.style.removeProperty('transform')
  }
  slide=to
  sync()
  render()
  if(moveFocus)cards[slide].querySelector('.photoButton').focus({preventScroll:true})
  if(motionOff.matches)return
  cards.forEach((card,i)=>{
   const end=getComputedStyle(card).transform
   const old=i===from, next=i===slide
   const startZ=old?4:next?3:1
   const endZ=next?4:old?2:1
   // The top print lifts away, then slips behind the incoming one.
   const middle=wide.matches?
     (old?`translate(${-dir*17}%, -2%) rotate(${-dir*4}deg) scale(1.01)`:
      next?`translate(${dir*8}%, -1%) rotate(${dir*2}deg)`:'scale(.94)'):
     old?`translate(${-dir*39}%, -4%) rotate(${-dir*16}deg) scale(1.025)`:
     next?`translate(${dir*15}%, -3%) rotate(${dir*5}deg) scale(1.015)`:'translate(0, -6%) rotate(0deg) scale(.91)'
   card.animate([
    {transform:start[i],zIndex:startZ},
    {transform:middle,zIndex:startZ,offset:.4},
    {transform:middle,zIndex:endZ,offset:.42},
    {transform:end,zIndex:endZ}
   ],{duration:480,easing:'cubic-bezier(.27,.58,.29,1)'})
  })
  if(!wide.matches)$('.compact .storyText').animate([{opacity:.4,translate:'0 4px'},{opacity:1,translate:'0 0'}],{duration:260})
 }
 album.addEventListener('keydown',e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
  e.preventDefault()
  const n=(slide+(e.key==='ArrowRight'?1:2))%3
  turn(n)
  album.querySelectorAll('.pick')[slide].focus({preventScroll:true})
 })
 album.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(ignoreClick)return
  const rear=e.target.closest('.printCard:not([data-side=front])')
  if(rear){turn(cards.indexOf(rear));return}
  if(!button)return
  const d=button.dataset
  if(d.turn)turn((slide+Number(d.turn)+3)%3)
  if(d.pick!==undefined)turn(Number(d.pick))
  if(d.index!==undefined){
   if(Number(d.index)===slide)(wide.matches?cards[slide]:$('.compact')).querySelector('[data-profile]').click()
   else turn(Number(d.index))
  }
 })
 deck.addEventListener('pointerdown',e=>{
  if(e.target.closest('.letter button'))return
  if(e.button!==0||!e.isPrimary||drag||!e.target.closest('.printCard'))return
  ignoreClick=false
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,active:false}
 })
 deck.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.active){
   if(Math.max(Math.abs(dx),Math.abs(dy))<7)return
   if(Math.abs(dy)>Math.abs(dx)){drag=null;return}
   deck.setPointerCapture(e.pointerId)
   drag.active=true
   deck.classList.add('lifting')
   cards.forEach(c=>c.getAnimations().forEach(a=>a.cancel()))
  }
  const front=cards[slide],width=front.offsetWidth
  drag.dx=dx
  const limit=wide.matches?.2:.43
  const x=Math.max(-limit,Math.min(limit,dx/width))
  front.style.transform=motionOff.matches?`translateX(${x*45}%)`:
    wide.matches?`translateX(${x*100}%) rotate(${x*13}deg) scale(1.005)`:
    `translate(${x*100}%,${-Math.abs(x)*10}%) rotate(${x*32-2}deg) scale(1.025)`
 })
 function finish(e){
  if(e.type==='lostpointercapture'&&e.target!==deck)return
  if(!drag||e.pointerId!==drag.id)return
  const {dx,active}=drag
  drag=null
  if(!active)return
  deck.classList.remove('lifting')
  ignoreClick=true
  setTimeout(()=>ignoreClick=false,0)
  const front=cards[slide]
  if(e.type==='pointerup'&&Math.abs(dx)>Math.min(68,front.offsetWidth*.16)){
   turn((slide+(dx<0?1:2))%3)
  }else{
   const pose=front.style.transform
   front.style.removeProperty('transform')
   if(!motionOff.matches)front.animate([{transform:pose},{transform:getComputedStyle(front).transform}],{duration:200,easing:'ease-out'})
  }
 }
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])deck.addEventListener(evt,finish)
 window.addEventListener('pointerup',finish)
}
