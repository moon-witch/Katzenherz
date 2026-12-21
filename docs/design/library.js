const {version,resolved,checks,components,screens}=window.katzenherzDesign
const get=id=>document.getElementById(id)
const el=(tag,content)=>{const n=document.createElement(tag);n.textContent=content;return n}
const anchor=(text,href)=>{const a=el('a',text);a.href=href;return a}
const option=(text,value)=>new Option(text,value)
const token=path=>'--kh-'+path.replace('.','-')
get('version').textContent='· '+version
function showChoice(){
 const method=document.querySelector('[name=via]:checked').value
 get('pay').disabled=!get('consent').checked
 get('pay').textContent='Weiter zu '+method
 get('hint').textContent=get('pay').disabled?'Bitte bestätige zuerst die monatliche Abbuchung.':'Demo · Keine Abbuchung'
 get('details').textContent='Pirate · CHF 15 pro Monat mit '+method+'. Dies ist eine Vorschau.'
}
document.querySelectorAll('[name=via],#consent').forEach(n=>n.onchange=showChoice)
get('pay').onclick=()=>document.querySelector('dialog').showModal()
showChoice()
get('heart').onclick=()=>{
 const next=get('heart').getAttribute('aria-pressed')!=='true'
 get('heart').setAttribute('aria-pressed',String(next))
 get('heart').textContent=next?'♥':'♡'
 get('saved').textContent=next?'Cali ist jetzt in deinen Favoriten.':'Noch keine Favoriten gespeichert.'
}
function changeState(){
 const [tone,msg]=[['info','Diese Adresse ist ein Beispiel.'],['info','Wird gespeichert …'],['error','Gib eine vollständige E-Mail-Adresse ein.'],['success','Änderungen gespeichert.'],['offline','Offline · Speichern ist erst nach der Verbindung möglich.']][get('state').selectedIndex]
 get('sample').value=tone==='error'?'lea@':'lea@example.test'
 get('sample').setAttribute('aria-invalid',String(tone==='error'))
 get('sample').setAttribute('aria-busy',String(get('state').selectedIndex===1))
 get('message').className=tone
 get('message').textContent=msg
}
get('state').onchange=changeState
changeState()
for(const family of new Set(components.map(c=>c[0])))get('family').add(option(family,family))
function renderComponents(){
 const query=get('find').value.trim().toLowerCase(),family=get('family').value
 const list=components.filter(c=>(!family||c[0]===family)&&c.join(' ').toLowerCase().includes(query))
 get('found').textContent=list.length+' of '+components.length+' components'
 get('parts').replaceChildren()
 for(const [category,name,props,rules] of list){
  const block=el('details','')
  block.id='part-'+name
  const head=el('summary',name)
  head.append(el('small',category))
  const links=el('div','')
  links.className='links'
  for(const [,id] of screens.filter(s=>s[4].split(', ').includes(name)))links.append(anchor(id,'#view-'+id))
  block.append(head,el('code',props),el('p',rules),links)
  get('parts').append(block)
 }
}
get('find').oninput=get('family').onchange=renderComponents
renderComponents()
for(const [group,id,path] of screens)get('screen').add(option(group+' · '+id+' · '+path,id))
function chooseScreen(id){
 const data=screens.find(r=>r[1]===id)
 if(!data)return
 const [,key,path,role,names,accept,file]=data
 get('screen').value=key
 const body=get('screenBody')
 const links=el('div','')
 links.className='links'
 for(const name of names.split(', '))links.append(anchor(name,'#part-'+name))
 const images=el('div','')
 images.className='compare'
 for(const width of [1440,390]){
  const url='screens/'+key+'-'+width+'.png'
  const img=el('img','')
  img.src=url;img.alt=key+' at '+width+' CSS pixels'
  const a=anchor('',url)
  a.append(img);images.append(a)
 }
 const open=anchor('Open prototype →','screens/'+file)
 open.className='primary'
 body.replaceChildren(el('h3',key+' · '+role),el('code','/[locale]'+(path==='/'?'':path)),el('p',accept),links,open,images)
}
get('screen').onchange=()=>{
 chooseScreen(get('screen').value)
 history.replaceState(null,'','#view-'+get('screen').value)
}
chooseScreen('home')
function route(){
 const id=location.hash.slice(1)
 if(id.startsWith('view-')){
  chooseScreen(id.slice(5));get('screen').focus({preventScroll:true});get('screens').scrollIntoView()
 }else if(id.startsWith('part-')){
  if(!get(id)){get('find').value='';get('family').value='';renderComponents()}
  const part=get(id)
  if(part){part.open=true;part.querySelector('summary').focus({preventScroll:true});part.scrollIntoView()}
 }
}
window.addEventListener('hashchange',route)
for(const [k,v] of Object.entries(resolved)){
 if(!k.startsWith('palette.'))continue
 const box=el('div',''),sample=el('div','')
 sample.style.backgroundColor=v
 box.append(sample,el('strong',k.split('.')[1]),el('small',v))
 get('swatches').append(box)
}
function showTokens(){
 const q=get('tokenSearch').value.toLowerCase().trim()
 const list=Object.entries(resolved).filter(([k,v])=>[k,v,token(k)].join(' ').toLowerCase().includes(q))
 get('matches').textContent=list.length+' tokens'
 get('values').replaceChildren()
 for(const [k,v] of list)get('values').append(el('dt',token(k)),el('dd',v))
}
get('tokenSearch').oninput=showTokens
showTokens()
for(const [a,b,ratio,min] of checks){
 const row=el('div',''),badge=el('strong',ratio+':1')
 badge.style.backgroundColor=resolved[b];badge.style.color=resolved[a]
 row.append(badge,el('span',a+' on '+b),el('small','Minimum '+min+':1'))
 get('pairs').append(row)
}
route()
