
$('.brand').href='home.html'
$('.brand').setAttribute('aria-label','KatzenHerz Startseite')
for(const id of JSON.parse(sessionStorage.getItem('kh-favs')||'[]'))saved.add(id)
if(saved.size){lead();render()}
if(location.hash==='#favoriten')$('[data-nav="1"]').click()
document.addEventListener('click',event=>{
 const button=event.target.closest('button')
 if(!button)return
 const d=button.dataset
 const target=d.profile?'profile.html?cat='+d.profile:d.sponsor?'checkout.html?cat='+d.sponsor+'&login=1':({2:'site.html?view=help',3:'site.html?view=about',4:'dashboard.html',5:'site.html?view=donate'})[d.nav]
 if(target){event.stopPropagation();location.href=target}
 if(d.like)setTimeout(()=>sessionStorage.setItem('kh-favs',JSON.stringify([...saved])))
},true)
window.addEventListener('pageshow',()=>{
 saved.clear()
 for(const id of JSON.parse(sessionStorage.getItem('kh-favs')||'[]'))saved.add(id)
 document.querySelectorAll('[data-like]').forEach(t=>t.setAttribute('aria-pressed',saved.has(+t.dataset.like)))
 if(favorites)render()
})

