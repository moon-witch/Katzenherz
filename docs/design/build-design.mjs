// Run from anywhere with Node. No packages, network or production code required.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const root=dirname(fileURLToPath(import.meta.url))
const read=f=>readFileSync(join(root,f),'utf8')
function emit(file, value){
 if(process.argv.includes('--check')) assert.equal(read(file)===value,true,file+' is stale. Run node build-design.mjs')
 else writeFileSync(join(root,file),value)
}
const {version,breakpoints,tokens}=JSON.parse(read('design-tokens.json'))
const raw={},resolved={}
for(const [group,entries] of Object.entries(tokens)){
 for(const [key,value] of Object.entries(entries)){
  assert.equal(typeof value,'string')
  raw[group+'.'+key]=value
 }
}
const alias=/^\{([\w.-]+)\}$/
const name=key=>'--kh-'+key.replaceAll('.','-')
function resolve(key,visited=[]){
 assert.ok(!visited.includes(key),'Circular token '+key)
 assert.ok(Object.hasOwn(raw,key),'Unknown token '+key)
 const ref=raw[key].match(alias)
 return ref?resolve(ref[1],[...visited,key]):raw[key]
}
let css='/* Generated from design-tokens.json v'+version+' by build-design.mjs */\n:root {\n'
for(const [key,value] of Object.entries(raw)){
 resolved[key]=resolve(key)
 const ref=value.match(alias)
 css+='  '+name(key)+': '+(ref?'var('+name(ref[1])+')':value)+';\n'
}
css+='}\n@media (prefers-reduced-motion: reduce) {\n  :root {\n'
for(const key of ['feedback','story','zoom','turn'])css+='    --kh-motion-'+key+': var(--kh-motion-instant);\n'
css+='  }\n}\n'
function luminance(hex){
 assert.match(hex,/^#[a-f0-9]{6}$/i)
 const [r,g,b]=hex.slice(1).match(/../g).map(h=>parseInt(h,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 return .2126*r+.7152*g+.0722*b
}
const checks=[]
function pair(a,b,min=4.5){
 const x=luminance(resolved[a]),y=luminance(resolved[b])
 const ratio=(Math.max(x,y)+.05)/(Math.min(x,y)+.05)
 assert.ok(ratio>=min,[a,b,ratio].join(' '))
 checks.push([a,b,ratio.toFixed(2),min])
}
for(const bg of ['canvas','raised','feature','selected','private','deck','gift']){
 for(const fg of ['text.primary','text.secondary','text.accent'])pair(fg,'surface.'+bg)
 pair('border.focus','surface.'+bg,3)
}
for(const bg of ['canvas','raised','feature','selected'])pair('border.control','surface.'+bg,3)
for(const tone of ['primary','hover','pressed'])pair('action.on-primary','action.'+tone)
for(const tone of ['success','warning','error','info','offline'])pair('status.'+tone,'status.'+tone+'-bg')
pair('text.disabled','surface.disabled')
const rows=(f,start)=>{
 let category=''
 const list=[]
 for(const line of read(f).split('\n')){
  if(line.startsWith('## '))category=line.slice(3)
  if(start.test(line))list.push([category,...line.slice(1,-1).split('|').map(x=>x.trim())])
 }
 return list
}
const components=rows('components.md',/^\| [A-Z][a-zA-Z]+ \|/).filter(r=>r[0]!=='Shared state contract'&&r[1]!=='Component')
const screens=rows('screen-map.md',/^\| [a-z]+ \|/)
const core=['home','stack','profile','checkout','dashboard','admin']
const ids=new Set([...core,...Array.from(read('screens/catalog.js').split('const titles')[0].matchAll(/\b([a-z]+):'/g),m=>m[1])])
assert.equal(ids.size,46)
assert.equal(screens.length,ids.size)
assert.equal(new Set(components.map(r=>r[1])).size,components.length)
assert.equal(new Set(screens.map(r=>r[2])).size,screens.length)
const known=new Set(components.map(r=>r[1]))
for(const r of screens){
 const [,id,route,access,composition,test]=r
 assert.equal(r.length,6,id)
 assert.ok(ids.delete(id),id)
 assert.ok(route.startsWith('/')&&access&&test,id)
 for(const component of composition.split(', '))assert.ok(known.has(component),component)
 for(const suffix of ['-1440.png','-390.png'])assert.ok(existsSync(join(root,'screens',id+suffix)),id+suffix)
 const file=core.includes(id)?id+'.html':'site.html'
 assert.ok(existsSync(join(root,'screens',file)),file)
 r.push(file+(core.includes(id)?'':'?view='+id))
}
for(const row of components){
 assert.equal(row.length,4,row[1])
 assert.ok(screens.some(r=>r[4].split(', ').includes(row[1])),row[1])
}
for(const f of ['design-system.md','developer-handoff.md','screen-map.md','components.md','accessibility.md','responsive-behaviour.md','README.md']){
 for(const [,link] of read(f).matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)){
  if(!['design-tokens.css','library-data.js'].includes(link)&&!link.includes('://'))assert.ok(existsSync(join(root,link.split('?')[0])),f+' → '+link)
 }
}
for(const f of ['library.css','library.html','library.js']){
 for(const [,key] of read(f).matchAll(/var\((--kh-[\w-]+)/g))assert.ok(Object.keys(raw).some(k=>name(k)===key),key)
}
emit('design-tokens.css',css)
emit('library-data.js','// Generated from the token source, components.md and screen-map.md.\nwindow.katzenherzDesign = '+JSON.stringify({version,breakpoints,resolved,checks,components,screens},null,2)+'\n')
console.log(Object.keys(raw).length+' tokens, '+checks.length+' contrast pairs, '+components.length+' components, '+screens.length+' screens checked')

