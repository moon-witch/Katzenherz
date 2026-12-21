
document.title=titles[view]+' · KatzenHerz'
document.body.classList.add('area'+group,'screen-'+view)
const navigation=[
 ['about','work','help','news','contact'],
 ['dashboard.html','plans','questions','saved','impact','gifts','billing','alerts','settings'],
 ['admin.html','tasks','imports','animals','pages','inbox','funds','farewell','history']
][group]
function navList(){
 return navigation.map(k=>`<a href="${hrefFor(k)}" ${k===view?'aria-current="page"':''}>${titles[k]||(group===2?'Chat':'Übersicht')}</a>`).join('')
}
if(group<2){
 publicHeader()
 document.querySelectorAll('header [aria-current],#dock [aria-current]').forEach(t=>t.removeAttribute('aria-current'))
 document.querySelectorAll(group?'[href="dashboard.html"]':'[href="site.html?view='+view+'"]').forEach(t=>t.setAttribute('aria-current','page'))
}else{
 $('header').innerHTML=logoLink+link('admin.html','Zum Chat','')+btn('allAdmin',icon('menu')+' Redaktion','')+link('home.html','Zur Website','')
 on('allAdmin',()=>panel('Redaktion','<nav>'+navList()+'</nav>'))
}
const rail=group?`<aside class="side"><h3>${Object.keys(sections)[group]}</h3><nav>${navList()}</nav></aside>`:''
main.innerHTML=rail+'<div class="pageBody">'+(group===1?btn('allAccount',icon('menu')+' Mein Bereich','more'):'')+screens[view]()+'</div>'
on('allAccount',()=>panel('Mein Bereich','<nav>'+navList()+'</nav>'))
givingEvents()
accountEvents()
officeEvents()

