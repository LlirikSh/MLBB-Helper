import fs from 'node:fs'
const root='https://molebuild.com/en/builds/'
const clean=x=>x?.replace(/<[^>]*>/g,'').replaceAll('&#39;',"'").replaceAll('&amp;','&').trim()
async function get(k){
 const r=await fetch(root+k,{signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error('MoleBuild '+r.status)
 return r.text()
}
export async function collect(db){
 const old=fs.existsSync('data/pro.json')?JSON.parse(fs.readFileSync('data/pro.json')):{rows:[]}
 const map=new Map(old.rows.map(r=>[r.id,r])), queue=new Set()
 for(const page of ['mseries','mpl','mpl/id-s18','mpl/ph-s18','mseries/m8','mseries/m7']){
 try{for(const m of (await get(page)).matchAll(/href="\/en\/builds\/([a-f0-9-]{36})"/g))queue.add(m[1])}catch(e){console.warn(page,e.message)}
 }
 const ids=[...queue].filter(k=>!map.has(k)||Date.now()-Date.parse(map.get(k).checked)>86400000)
 const requested=ids.length;let count=0
 async function worker(){
 while(ids.length){
 const id=ids.shift()
 try{
 const s=(await get(id)).split('<h1>')[1]?.split('<h2>More builds')[0]||''
 const title=clean(s.split('</h1>')[0]).split(' — ')[0]
 const hero=clean(s.match(/Hero: <a[^>]*>(.*?)<\/a>/)?.[1])
 const h=db.heroes.find(h=>h.name.toLowerCase()===hero?.toLowerCase())
 const patch=s.match(/Patch: ([\d.a-z]+)/)?.[1]
 const published=clean(s.match(/Published ([^<]+)/)?.[1])
 const match=clean(s.match(/Published [^<]+<\/p><p>(.*?)<\/p>/)?.[1])
 const items=[...s.matchAll(/<li>(.*?)<\/li>/g)].map(m=>clean(m[1]))
 const [emblem,t]=clean(s.match(/<h2>Emblem<\/h2><p>(.*?)<\/p>/)?.[1])?.split(' — talents: ')||[]
 const spell=clean(s.match(/<h2>Battle spell<\/h2><p>(.*?)<\/p>/)?.[1])
 if(!h||!patch||!items.length||items.length>6||!spell||!t||t.split(", ").length!==3||!/^M(?:PL|[0-9])/.test(title)||/advanced server|test server/i.test(s))continue
 map.set(id,{id,hero:h.slug,title,patch,published,match,items,emblem,talents:t.split(', '),spell,checked:new Date().toISOString()});count++
 }catch(e){console.warn(id,e.message)}
 }
 }
 await Promise.all([worker(),worker(),worker()])
 if(!count&&(!queue.size||requested||!map.size))throw Error('MoleBuild offline')
 const rows=[...map.values()].sort((a,b)=>b.patch.localeCompare(a.patch,'en',{numeric:true})).slice(0,600)
 const world=fs.existsSync('world.json')?JSON.parse(fs.readFileSync('world.json')):[]
 const payload={date:new Date().toISOString(),rows,world}
 fs.writeFileSync('data/pro.json',JSON.stringify(payload))
 fs.writeFileSync('data/pro.js','globalThis.PRO='+JSON.stringify(payload).replaceAll('<','\\u003c'))
 console.log(queue.size,count,rows.length,new Set(rows.map(r=>r.hero)).size)
}
