import './data/feeds.js'
import './data/game.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {analyse,H,I,allowed}=Function(fs.readFileSync('engine.js','utf8')+';return {analyse,H,I,allowed}')()
let n=0
for(const p of DB.patches)assert(!/advanced|test server/i.test(p.link))
for(const h of DB.heroes){
 assert(h.skills.length>=4&&h.skills.every(x=>x.description))
 assert(Object.keys(h.guides).length)
 for(const lane in h.guides)for(const e of [[],[H.estes,H.miya,H.tigreal,H.nana,H.hayabusa],[H.valir,H.kagura,H.eudora,H.aurora,H.gord]]){
 const a=analyse(h,lane,e)
 assert.equal(new Set(a.builds.map(x=>[...x.list].sort().join())).size,3,h.slug)
 for(const b of a.builds){
 assert.equal(b.list.length,6,h.slug)
 b.list.forEach((k,j)=>{assert(allowed(h.slug,k,b.list.slice(0,j)));assert(fs.existsSync('img/'+k+'.webp'))})
 n++
 }
 }
}
assert(!allowed('bruno','golden-staff',[]))
assert(!allowed('beatrix','berserker-s-fury',[]))
console.log(n,'builds OK')
const rank=Function(fs.readFileSync('engine.js','utf8')+';return rankPicks')()
const enemies=[H.estes,H.miya,H.nana,H.tigreal,H.hayabusa]
for(const l of ['Exp','Gold','Mid','Roam','Jungle']){
 const picks=rank(enemies,l)
 assert(picks.length)
 picks.forEach((p,j)=>{
 assert(!enemies.includes(p.h)&&p.h.lanes.includes(l)&&p.good.length)
 if(j)assert(p.score<=picks[j-1].score)
 })
}
console.log('5 lanes OK')
let goldMatches=0;const api=Function(fs.readFileSync('engine.js','utf8')+';return {popularBuild,opponents}')()
for(const x of DB.heroes)for(const l of x.lanes){
 const {items,top}=api.popularBuild(x,l)
 assert.equal(new Set(items).size,6,x.slug)
 assert(top.emblem&&top.talents.length===3&&top.spell)
 const a=api.opponents(x,l)
 assert(a.every(p=>p.x!==x&&p.x.lanes.includes(l)))
 assert(Array.isArray(a)); if(l==='Gold'&&a.length)goldMatches++
}
assert(goldMatches>0);console.log('Profiles OK')
const {kitKey,rankPicks}=Function(fs.readFileSync('engine.js','utf8')+';return {kitKey,rankPicks}')()
for(const x of DB.heroes)for(const g of Object.values(x.guides))for(const b of [g,...g.core]){
 for(const k of [kitKey('emblems',b.emblem),kitKey('spells',b.spell),...b.talents.map(t=>kitKey('talents',t))]){
 assert(fs.existsSync('img/'+k+'.webp'),k)
 }
}
const pair=rankPicks([],'Gold','Roam','atlas')
assert(pair.length&&pair.every(p=>p.partners.length===1&&p.partners[0]===H.atlas))
assert(!rankPicks([H.atlas],'Gold','Roam').some(p=>p.partners.includes(H.atlas)))
console.log('Icons and duo OK')
const {metaOrder}=Function(fs.readFileSync('engine.js','utf8')+';return {metaOrder}')()
const trio=['belerick','minotaur','marcel']
for(const tier of ['all','epic','legend','mythic','honor','glory']){
 const picks=rankPicks([],'Gold','Roam',trio,tier)
 assert(trio.every(id=>picks.some(x=>x.partners.includes(H[id]))))
 assert(picks.every(x=>x.partners.every(y=>trio.includes(y.slug))))
 assert(metaOrder('Roam',tier).length>=3)
}
console.log('Multiple allies OK')
import './sources.js'
const sources=FEEDS
for(const n of [1,3,7,15,30])for(const l of ['all','epic','legend','mythic','honor','glory']){
 for(const t of [sources.moon[n].tables[l],sources.core.tables[n][l]]){
 assert(Object.keys(t).length>=125)
 for(const values of Object.values(t))assert(values.length===3&&values.every(x=>Number.isFinite(x)&&x>=0&&x<=100))
 }
}
assert(Object.keys(sources.counters.pairs).length>500)
assert(sources.wiki.versions.length)
console.log('30 Moonton + 30 Core tables, Moonton pairs and Wiki OK')
for(const patch of DB.patches){
 assert(patch.parts)
 assert(!/advanced server|расширенном сервере|тестовом сервере/i.test(JSON.stringify(patch.parts)))
 for(const row of patch.parts.items||[])if(row.slug)assert(I[row.slug])
}
const p223=DB.patches.find(p=>p.version==='2.2.23')
if(p223){
 assert(p223.parts.items.some(a=>a.slug==='antique-cuirass'&&a.type==='buff'))
 assert(p223.parts.items.some(a=>a.slug==='chastise-pauldron'&&a.type==='nerf'))
 assert(p223.parts.spells.length&&p223.parts.field.length)
}
console.log('Patch sections OK')
const plan=Function(fs.readFileSync('engine.js','utf8')+';return shoppingPlan')()
for(const x of DB.items.filter(x=>x.price&&!x.old)){
 const p=plan(x.slug,new Set(),x.price)
 assert.equal(p.best.id,'r')
 for(const budget of [0,250,500,x.price-1]){
 const q=plan(x.slug,new Set(),budget)
 assert(!q.best||q.best.cost<=budget)
 }
}
const sword='blade-of-despair'
assert.equal(plan(sword,new Set(),250).best.x.slug,'dagger')
assert.equal(plan(sword,new Set(['r.0.0']),660,0).best.x.slug,'legion-sword')
assert.equal(plan(sword,new Set(['r.0','r.1']),1190,0).best.x.slug,sword)
assert.equal(plan(sword,new Set(),0).cheapest.cost,250)
assert(!plan(sword,new Set(),3010,0).best)
console.log('Shop OK')
const {planMatch}=Function(fs.readFileSync('engine.js','utf8')+';return {planMatch}')()
for(const x of DB.heroes){
 assert(x.coach.combos.length&&x.coach.weaknesses.length)
 for(const s of x.skills)if(s.art)assert(fs.existsSync('img/'+s.art+'.webp'))
 for(const l of x.lanes)for(const e of [H.miya,H.eudora,H.akai,H.bane]){
 const r=planMatch(x,l,[e],'behind',e.slug)
 const b=r.builds[2]
 assert.equal(b.list.length,6)
 assert.equal(new Set(b.list).size,6)
 assert(r.guard&&b.list.includes(r.guard),x.slug+' vs '+e.slug)
 }
}
console.log('Coach and match state OK')
const patchApi=Function(fs.readFileSync('learn.js','utf8').split('document.addEventListener')[0]+';return {patchDelta}')()
assert.equal(patchApi.patchDelta({history:{start:'2025-01-01',winRate:[]}}, {date:'2025-01-08'}),null)
const series=Array.from({length:15},(_,j)=>j)
assert.deepEqual(patchApi.patchDelta({history:{start:'2025-01-01',winRate:series,banRate:series,pickRate:series}},{date:'2025-01-08'})[0],{before:3,after:11})
console.log('Patch windows OK')
const stages=Function(fs.readFileSync('engine.js','utf8')+';return phaseProfiles')()
for(const x of DB.heroes){
 const p=stages[x.slug]
 assert(p&&/^[012]+$/.test(p.peaks)&&p.advice.length===3&&p.why,x.slug)
}
console.log('Stages OK',DB.heroes.length)
const manualHeroes=['miya','bruno','layla','irithel']
const choices=rankPicks([],'Gold','Roam',trio,'all',[],manualHeroes)
assert.deepEqual(choices.map(x=>x.h.slug).sort(),manualHeroes.slice().sort())
assert(choices.every(x=>x.partners.every(p=>trio.includes(p.slug))))
console.log('Manual draft OK')
assert.equal(H.aamon.ru,'Эймон')
assert.deepEqual(rankPicks([H.miya],'Gold','',[],'all',[],['miya','bruno']).map(x=>x.h.slug),['bruno'])


import './data/pro.js'

const proTest=Function('mode','focusEnemy','matchState',fs.readFileSync('engine.js','utf8')+'\n'+fs.readFileSync('pro.js','utf8').split('function proCard')[0]+';return {forecast,proKey,H}')(2,'','even')
for(const r of PRO.rows){
 const h=proTest.H[r.hero]
 assert(r.items.every(proTest.proKey),r.title)
 for(const adapt of [true,false]){
 const b=proTest.forecast(h,h.lanes[0],r,[H.estes,H.miya,H.saber],adapt)
 assert.equal(b.list.length,6,r.title)
 b.list.forEach((k,i)=>assert(allowed(h.slug,k,b.list.slice(0,i))))
 }
}
console.log(PRO.rows.length,'tournament cards OK')
