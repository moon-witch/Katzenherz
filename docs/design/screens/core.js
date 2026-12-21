const shots={"0": "../assets/website/animals/pirate/64aaa4a8-dda6-4cdc-9b5e-34c5b60dfdb0.jpg", "1": "../assets/website/animals/pirate/619b707c-e9ed-4cb3-9b6c-51b3f3c3ef87.jpg", "2": "../assets/website/animals/pirate/c68a0453-1a50-45d1-8d1f-117fb53a64fc.jpg", "3": "../assets/website/animals/cali/7189b293-1103-4c8f-b400-e6c81e8696fe.jpg", "4": "../assets/website/animals/cali/41c1ce45-6e0e-48f5-862c-569142c74636.jpg", "5": "../assets/website/animals/cali/74c64020-8db6-4e4b-a0de-1ce9eac460bb.jpg", "6": "../assets/website/animals/cali/8dcef411-cc0a-4e0a-988c-68c98de181f2.jpg", "7": "../assets/website/animals/onkel/990ecf78-63dc-4b22-a56b-62321c56dc86.jpg", "8": "../assets/website/animals/onkel/25f2fa4c-977b-4071-959e-52b36d49bae9.jpg", "10": "../assets/website/animals/onkel/f156c7f5-c76e-4485-af84-3123047f267b.jpg", "11": "../assets/website/animals/azhar/c8e41572-1300-4949-b33c-fc62e90202c9.jpg", "12": "../assets/website/animals/azhar/8e2e9661-9784-4d65-be1c-6cffe3d0c50a.jpg", "15": "../assets/website/animals/azhar/16b21cbb-9abe-4d2d-bf9d-dddc3b6b8512.jpg", "16": "../assets/website/animals/amber/5acb128e-b65a-469a-bc67-8121de1df484.jpg", "17": "../assets/website/animals/amber/3536441f-2b05-49b6-8ef5-a788bcd9bae1.jpg", "18": "../assets/website/animals/amber/953f77ff-34e5-41e4-99a6-b919243364a8.jpg", "19": "../assets/website/animals/amber/20a4355d-f85c-4566-9cd4-995c1e322790.jpg", "23": "../assets/website/animals/calimero/afd2e422-49b6-4177-b3b7-3ec360331aba.jpg", "25": "../assets/website/animals/calimero/c585e390-e97e-41ce-827b-053b339db16a.jpg", "27": "../assets/website/animals/tipy/411f47fd-6165-4dcd-bcaf-57f569ce5194.jpg", "28": "../assets/website/animals/tipy/ae588449-89bf-4db8-b7e0-bbb159300055.jpg", "29": "../assets/website/animals/tipy/2cdbe4da-1e85-476a-a1b3-78cdfef15b99.jpg", "30": "../assets/website/animals/tipy/6fb2e82c-e0ea-4cda-8cbf-06bc9e24aa4f.jpg"}
const params=new URLSearchParams(location.search)
const catFor=id=>cats.find(c=>c.id===Number(id))||cats.find(c=>c.id===311)
const current=catFor(params.get('cat'))
const main=$('main'), modal=$('dialog')
const textSafe=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
Object.assign(icons,{
 arrow:'M4 12h16m-7-7 7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',check:'M4 12l5 5L20 6',
 paw:'M5 10c-3 0-4-6-1-6s4 6 1 6ZM10 7C7 7 6 1 9 1s4 6 1 6ZM15 7c-3 0-2-6 1-6s2 6-1 6ZM20 11c-3 0-2-6 1-6s2 6-1 6ZM6 14q6-10 12 0c5 7-1 9-6 6-5 3-11 1-6-6Z',
 gift:'M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C-2 9 7-4 12 9c14 0 5-13 0 0',
 mail:'M2 5h20v14H2zM2 5l10 8L22 5', lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
 chat:'M4 16A9 8 0 1 1 9 19L3 21Z M8 10h8m-8 4h5',
 photo:'M3 3h18v18H3zM3 17l6-6 5 5 3-3 4 4M17 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 settings:'M3 7h6m4 0h8M3 17h11m4 0h3M9 4v6M17 14v6',
 plus:'M4 12h16M12 4v16',send:'M12 20V4m-7 7 7-7 7 7',draft:'M5 3h10l4 4v14H5zM9 11h6m-6 5h6M14 3v5h5',
 bell:'M4 17h16l-2-3V9a6 6 0 1 0-12 0v5zM10 20q2 3 4 0',
 edit:'M3 21l1-5L17 3l4 4L8 20zM14 6l4 4',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 bowl:'M2 12h20q-1 8-7 8H9q-6 0-7-8ZM5 11Q4 7 9 7Q11 2 15 7Q20 7 19 11',
 care:'M12 22S3 19 3 12V5l9-3 9 3v7q0 7-9 10ZM8 12h8m-4-4v8',
 calendar:'M3 5h18v16H3zM7 3v5m10-5v5M3 11h18',down:'M5 9l7 7 7-7'
})
const logoLink='<a class="brand" href="home.html" aria-label="KatzenHerz Startseite"><img src="../assets/website/branding/logo.png" alt="KatzenHerz"></a>'
const locationFor=c=>c.place==='Kreta'?'Chania, Kreta':'Peristeri, Athen'
const pageLink=(page,c)=>page+'.html?cat='+c.id
const portrait=(c,cls='')=>`<img class="${cls}" src="${images[c.id]}" alt="${c.name}" style="object-position:50% ${c.y}%">`
const headerLinks=[
 '<a href="stack.html">'+icon('paw')+'Unsere Katzen</a>',
 '<a href="site.html?view=help">Patenschaft</a>',
 '<a href="site.html?view=about">Über uns</a>',
 '<a href="stack.html#favoriten">'+icon('heart')+'Favoriten</a>',
 '<a href="dashboard.html">'+icon('user')+'Mein Bereich</a>',
 '<button data-do="donate" class="action">'+icon('gift')+'Spenden</button>'
]
const secondary='<a href="site.html?view=work">Unsere Arbeit</a><a href="site.html?view=news">Aktuelles</a><a href="site.html?view=contact">Kontakt</a><a href="site.html?view=install">App installieren</a><a href="site.html?view=login">Anmelden</a>'
function publicHeader(){
 $('header').innerHTML=logoLink+'<nav aria-label="Hauptnavigation">'+headerLinks.join('')+'</nav><button id="menu" data-do="menu" aria-label="Menü öffnen">'+icon('menu')+'</button>'
 $('#dock').innerHTML=[0,3,5,4].map(i=>headerLinks[i]).join('')
 if(!document.body.classList.contains('home')){
  const link=document.body.classList.contains('dashboard')?'dashboard.html':'stack.html'
  document.querySelectorAll('a[href="'+link+'"]').forEach(a=>a.setAttribute('aria-current','page'))
 }
 main.insertAdjacentHTML('afterend','<footer><span>Designvorschau · Beispieldaten · Keine echten Zahlungen</span><nav style="flex-wrap:wrap">'+secondary+'<a href="home.html">Startseite</a><a href="admin.html">Admin-Demo</a></nav></footer>')
}
$('#close').innerHTML=icon('x')
$('#close').onclick=()=>modal.close()
function panel(title,body){
 $('#content').innerHTML='<h2 id="modalHeading">'+title+'</h2>'+body
 if(!modal.open)modal.showModal()
 modal.scrollTop=0;$('#close').focus({preventScroll:true})
}
function flash(message){
 $('#toast')?.remove()
 const bar=document.createElement('div')
 bar.id='toast';bar.setAttribute('role','status');bar.textContent=message
 document.body.append(bar);setTimeout(()=>bar.remove(),3000)
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-do]')
 if(!button)return
 const action=button.dataset.do
 if(action==='menu')panel('Menü','<nav>'+headerLinks.join('')+secondary+'<a href="admin.html">Admin-Demo</a></nav>')
 if(action==='donate')location.href='site.html?view=donate'
 if(action==='close')modal.close()
})
document.addEventListener('click',e=>{if(e.target.closest('dialog a'))modal.close()})
const updates={
 311:{title:'Ein Plätzchen in der Sonne',body:'Heute Morgen hat Pirate seinen Korb direkt am Fenster entdeckt. Dora erzählt, dass er dort bis zum Mittag geschlafen hat.',pic:0},
 51:{title:'Zwischen den Gänseblümchen',body:'Bei ihrer Morgenrunde hat Piroska Cali mitten in den Blumen gefunden. Dort hat sie es sich nach dem Frühstück gemütlich gemacht.',pic:4}
}
const updateFor=c=>updates[c.id]||{title:'Ein kleiner Gruß von '+c.name,body:c.story,pic:null}
const updateCard=(c,u)=>`<article class="entry"><div class="row"><strong>${c.name} · ${c.place}</strong><span class="private">${icon('lock')} Für Paten</span></div><img src="${u.pic==null?images[c.id]:shots[u.pic]}" alt="${textSafe(u.alt||c.name)}"><h3>${textSafe(u.title)}</h3><p>${textSafe(u.body)}</p></article>`
