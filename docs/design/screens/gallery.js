document.querySelectorAll('[data-icon]').forEach(x=>x.insertAdjacentHTML('afterbegin',icon(x.dataset.icon)))
$('.first').style.backgroundImage='url('+images[54]+')'
$('.second').style.backgroundImage='url('+images[23]+')'
let state=[0,0,0,0,0],only=false
const hearts=new Set(),dlg=$('dialog')
function fields(){return labels.map((opts,i)=>'<select aria-label="'+opts[0]+'">'+opts.map((t,j)=>'<option '+(state[i]===j?'selected':'')+'>'+t+'</option>').join('')+'</select>').join('')}
function card(c,big){
return '<article><button class="photo'+(c.colony?' colony':'')+'"  data-cat="'+c.id+'" aria-label="'+c.name+' kennenlernen"><img style="object-position:50% '+c.y+'%" src="'+images[c.id]+'" alt=""></button><button class="like" data-save="'+c.id+'" aria-label="'+c.name+' als Favorit" aria-pressed="'+hearts.has(c.id)+'">'+icon('heart')+'</button><div class="copy"><h3><button data-cat="'+c.id+'">'+c.name+'</button></h3><div class="facts">'+icon('pin')+c.place+' · '+(c.age?c.age+' Jahre':'Alter unbekannt')+'</div>'+(c.need?'<span class="badge">'+c.need+'</span>':'')+'<p>'+c.story+'</p><div class="cta"><small>'+monthlyPrice+'</small><button class="primary" data-give="'+c.id+'">'+icon('heart')+(big?'Patenschaft übernehmen':'Patenschaft')+'</button></div></div></article>'}
function matches(options){
let [s,a,n,l,o]=options,q=$('#query').value.toLowerCase().trim()
let result=cats.filter(c=>(!only||hearts.has(c.id))&&c.name.toLowerCase().includes(q)&&(!s||c.sex===labels[0][s])&&(!a||c.age&&(a===1?c.age<=5:a===2?c.age>=6&&c.age<=9:c.age>=10))&&(!n||n===1&&c.need&&!c.colony||n===2&&c.colony)&&(!l||c.place===labels[3][l]))
if(o)result.sort((x,y)=>o<3?x.name.localeCompare(y.name,'de')*(o===1?1:-1):x.age==null?1:y.age==null?-1:(x.age-y.age)*(o===3?1:-1))
return result}
function render(){
let result=matches(state),q=$('#query').value.trim()
let all=!state.some(Boolean)&&!q&&!only
$('#featured').hidden=!all
$('#top').innerHTML=all?result.splice(0,2).map(c=>card(c,true)).join(''):''
$('#heading').textContent=all?'Weitere Katzen':only?'Favoriten':'Suchergebnisse'
$('#list').innerHTML=result.length?result.map(c=>card(c,false)).join(''):'<p>'+(only&&!hearts.size?'Tippe auf ein Herz, um eine Katze zu merken.':'Keine passenden Katzen gefunden.')+'</p>'
$('#count').textContent=result.length+' '+(result.length===1?'Katze':'Katzen')
$('#chips').innerHTML=state.map((v,i)=>v?'<button data-clear="'+i+'">'+labels[i][v]+' ×</button>':'').join('')+(all?'':'<button id="reset">Alle anzeigen</button>')
$('#saved').setAttribute('aria-pressed',only)
$('#filter').innerHTML=icon('filter')+'Filter & Sortierung'+(state.some(Boolean)?' ('+state.filter(Boolean).length+')':'')
}
function panel(html){$('#panel').onchange=null;$('#panel').innerHTML=html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function apply(el){state=[...el.querySelectorAll('select')].map(e=>e.selectedIndex);$('#fields').innerHTML=fields();render()}
$('#fields').innerHTML=fields()
$('#fields').onchange=e=>{let i=[...$('#fields').children].indexOf(e.target);apply($('#fields'));$('#fields').children[i].focus()}
$('#query').oninput=render
document.onclick=e=>{
let t=e.target.closest('button');if(!t)return
let d=t.dataset,c=cats.find(x=>x.id===+(d.cat||d.give||d.save))
if(t.id==='close')dlg.close()
if(t.id==='filter'){panel('<h2>Filter & Sortierung</h2>'+fields()+'<button class="primary" id="apply">Ergebnisse anzeigen</button>')
const update=()=>{let n=matches([...$('#panel').querySelectorAll('select')].map(e=>e.selectedIndex)).length;$('#apply').textContent=n+(n===1?' Katze':' Katzen')+' anzeigen'}
$('#panel').onchange=update;update()}
if(t.id==='apply'){apply($('#panel'));dlg.close()}
if(t.id==='saved'){only=!only;render();$('#cats').scrollIntoView()}
if(t.id==='reset'){only=false;state.fill(0);$('#query').value='';$('#fields').innerHTML=fields();render()}
if(d.clear){state[+d.clear]=0;$('#fields').innerHTML=fields();render()}
if(d.save){hearts.has(c.id)?hearts.delete(c.id):hearts.add(c.id);t.setAttribute('aria-pressed',hearts.has(c.id));if(only)render()}
if(d.cat)panel('<img src="'+images[c.id]+'" alt="'+c.name+'"><h3>'+c.name+' · '+c.place+'</h3><p>'+c.story+'</p><button class="primary" data-give="'+c.id+'">Patenschaft für CHF 15 pro Monat</button>')
if(d.give)panel('<h2>Patenschaft für '+c.name+'</h2><p>'+monthlyPrice+' · monatliche Zahlung über PayPal oder TWINT.</p><p>Mehrere Menschen können dieselbe Katze unterstützen. Du erhältst Zugang zu den persönlichen Updates.</p><small>Designvorschau · keine Anmeldung oder Zahlung</small>')
if(t.id==='menu')panel('<h2>Menü</h2><button id="home">Unsere Katzen</button><button data-demo>Mein Bereich</button><a href="?design=a">A · Sonnenlicht</a><a href="?design=b">B · Fotoalbum</a>')
if(t.id==='home')dlg.close()
if('demo'in d)panel('<h2>'+(t.textContent||'Mein Bereich')+'</h2><p>Diese Vorschau zeigt die Katzengalerie. Weitere Seiten folgen nach der Designauswahl.</p>')
}
render()
