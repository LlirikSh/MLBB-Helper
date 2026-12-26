function patchText(html){
 return html.replace(/<br\s*\/?>|<\/?(?:li|p|dd|h[2-6]|tr)\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,' ')
 .replace(/&#(x?[0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(Math.min(1114111,parseInt(n.replace(/^x/i,''),/^x/i.test(n)?16:10)||32)))
 .replaceAll('&amp;','&').replaceAll('&nbsp;',' ').replaceAll('&quot;','"')
 .split('\n').map(l=>l.replace(/\s+/g,' ').trim()).filter(l=>l&&l!=='-'&&!/advanced server|расширенном сервере|тестовом сервере/i.test(l)).join('\n')
}
function patchParts(source,items){
 const groups={}
 function add(k,obj){(groups[k]??=[]).push(obj)}
 for(const hero of source.newHeroes||[])add('newHero',{title:hero.name,body:[hero.epithet,hero.feature,...(hero.lore||[])].filter(Boolean).join('\n')})
 for(const s of source.sections){
 if(!s.anchor||s.anchor==='references')continue
 for(const block of s.html.split(/(?=<h3\b)/i)){
 const head=block.match(/^<h3\b[^>]*>(.*?)<\/h3>/i)?.[0]||''
 const key=head+' '+s.anchor+' '+block.slice(0,90)
 const title=patchText(head||s.title||'').replace(/^[IVXА-ЯA-Z]+\.\s*/,'')
 const body=patchText(block.slice(head.length))
 if(!body)continue
 const cat=/equipment|item-adjust|снаряжени|оборудован/i.test(head+' '+s.anchor)?'items':/emblem|talent|талант|эмблем/i.test(head+' '+s.anchor)?'talents':/spell|заклинан/i.test(head+' '+s.anchor)?'spells':/bug-fix|исправления ошибок/i.test(key)?'fix':/game-mode|mode-adjust/.test(s.anchor)?'mode':/system/.test(s.anchor)?'system':/battlefield/.test(s.anchor)?'field':/new-hero|revamped-hero/.test(s.anchor)?'newHero':/event/.test(s.anchor)?'events':'other'
 if(cat!=='items'){add(cat,{title,body});continue}
 let current
 for(const line of body.split('\n')){
 const name=line.replace(/^\[\s*/,'').replace(/\s*\]?\s*(?:БУФФ|НЕРФ|УСИЛИТЕЛЬ|НАСТРОЙКА|NERF|BUFF|ADJUST)?\s*[↑↓~↔]?$/i,'').trim()
 const item=items.find(x=>x.name===name||x.ru===name)
 if(item||!current||/^\[Roaming Blessing/i.test(line)){
 current={title:item?item.ru:line,slug:item?.slug,type:line.includes('↑')?'buff':line.includes('↓')?'nerf':'adjust',body:''}
 add('items',current)
 }else current.body+=(current.body?'\n':'')+line
 }
 }
 }
 return groups
}
function enrichPatches(data,raw){
 for(const p of data.patches){
 const source=raw[p.version]
 p.parts=patchParts(source,data.items)
 p.body=source.sections.map(s=>[s.title,patchText(s.html)].filter(Boolean).join('\n')).join('\n\n')
 }
 const latest=data.patches.find(p=>p.parts.items?.length)
 if(latest?.version==='2.2.23')for(const [slug,before,after] of [['antique-cuirass','на 6%','на 8%'],['chastise-pauldron','до 75%','до 80%']]){
 const x=data.items.find(y=>y.slug===slug)
 if(x?.passive?.includes(before)&&latest.parts.items.some(a=>a.slug===slug&&a.body.includes('→ '+after.split(' ')[1]))){
 x.passive=x.passive.replace(before,after)
 x.corrected=latest.version
 }
 }
 return data
}
globalThis.enrichPatches=enrichPatches
function combineNotes(current,previous=[]){
 const map=new Map([...previous,...current].map(x=>[x.version,x]))
 return [...map.values()].sort((a,b)=>b.date.localeCompare(a.date)||b.version.localeCompare(a.version,'en',{numeric:true}))
}
globalThis.combineNotes=combineNotes
function mainNotes(p){
const patches=Object.values(p).filter(x=>{
 const note=[x.title,x.link,x.server,x.sections[0]?.html].join(' ')
 if(/advanced|test server|preview|beta|тестов|расширенном/i.test(note))return false
 if(x.source==='liquipedia'&&/^\d+\.\d+\.\d+[a-z]$/.test(x.version)&&x.link==='https://liquipedia.net/mobilelegends/Patch_'+x.version&&x.adjustments?.length){
 const parent=p[x.version.slice(0,-1)]
 return !!parent&&(/original server|официальном сервере|исходном сервере|основном сервере/i.test(parent.sections[0]?.html)||parent.version==='2.1.95')&&!/advanced|test server|расширенном|тестов/i.test(parent.title+' '+parent.link+' '+parent.sections[0]?.html)
}
return /original server|основном сервере|официальном сервере|исходном сервере/i.test(note)||['2.2.16a','2.1.95'].includes(x.version)
}).sort((a,b)=>b.date.localeCompare(a.date)).map(({version,title,link,date,adjustments,sections})=>({version,link,date,adjustments,body:sections.map(a=>a.html.replace(/<[^>]*>/g,' ').replace(/ +/g,' ')).join('\n')}))
for(const patch of patches){
 patch.body=patch.body.split('\n').filter(line=>!/advanced server|расширенном сервере|тестовом сервере/i.test(line)).join('\n')
}

if(!patches.length||patches.some(x=>!/^https:\/\//.test(x.link)||!Array.isArray(x.adjustments)||!x.body.trim()||!Number.isFinite(Date.parse(x.date))))throw Error('patch')
return patches
}
globalThis.notesOnly=async function(db){
 const r=await fetch('https://raw.githubusercontent.com/achedon12/mlbb/main/src/data/game/patches/ru.json',{cache:'no-store',signal:AbortSignal.timeout(25000)})
 if(!r.ok)throw Error('HTTP '+r.status)
 const raw=await r.json(), patches=mainNotes(raw)
 const merged=combineNotes(patches,db.patches);if(!patches.some(x=>x.version===db.patches[0].version||x.date>=db.patches[0].date)&&!db.patches[0].link.includes('mlbbhub.com'))throw Error('old')
 return {...enrichPatches({...db,items:structuredClone(db.items),patches},raw),patches:merged}
}
globalThis.loadSnapshot=async function(labels,icon=()=>{}){
const root='https://raw.githubusercontent.com/achedon12/mlbb/main/'
const load=async path=>{
 const r=await fetch(root+'src/data/game/'+path+'.json',{cache:'no-store',signal:AbortSignal.timeout(60000)})
 if(!r.ok)throw Error(path+' '+r.status)
 return r.json()
}
const [roster,items,skills,s,p,visuals,sync,english,analysis,combos,evolution]=await Promise.all('heroes items/ru skills/ru statistics patches/ru visuals sync skills analyses/ru combos/ru evolution'.split(' ').map(load))
const heroes=roster.filter(h=>analysis[h.slug]&&skills[h.slug]?.length&&Object.keys(s.guides[h.slug]||{}).length)
const pending=roster.filter(h=>!heroes.includes(h)).map(h=>h.name)
const archived='bloodlust-axe calamity-reaper necklace-of-durance scarlet-phantom shadow-twinblades'.split(' ')
for(const x of items){
 x.ru=labels[x.slug]||x.name
 x.old=archived.includes(x.slug)
 icon(x,visuals.items[x.slug])
}
for(const h of heroes){
 const id=h.slug
 h.ru=labels[id]||h.name
 h.skills=skills[id].map((x,j)=>({...x,en:english[id]?.[j]?.description}))
 for(const [j,skill] of h.skills.entries()){
 const url=visuals.skills[id]?.[skill.name]
 if(url){
 skill.art='skill-'+id+'-'+j
 icon({slug:skill.art},url)
 }
 }
 const guide=analysis[id]
 h.coach={summary:guide.summary,analysis:guide.analysis,strengths:guide.strengths,weaknesses:guide.weaknesses,combos:(combos[id]||[]).map(c=>({type:c.type,description:c.description,steps:c.skills.map(x=>x.basicAttack?'AA':x.name||'?')}))}
 h.history=evolution.history[id];h.duration=evolution.duration[id];h.rate=s.rankings.rates[id]
  const rel=s.relations[id]
 h.counter=s.counters[id]?.all||(rel?{strong:rel.strongAgainst.map(slug=>({slug})),weak:rel.weakAgainst.map(slug=>({slug})),editorial:true}:null)
 h.byTier=Object.fromEntries(Object.entries(s.counters[id]||{}).filter(([k])=>k!=='all').map(([k,a])=>[k,{weak:a.weak.map(x=>x.slug),strong:a.strong.map(x=>x.slug)}]))
 h.meta=Object.fromEntries(Object.entries(s.rankings.byRank).map(([k,v])=>[k,v[id]]))
 h.pairs=Object.fromEntries(Object.entries(s.teammates[id]||{}).map(([k,v])=>[k,v.filter(x=>x.advantage>0).map(x=>x.slug)]))
 h.friends=s.relations[id]?.synergies||[]
 h.duo=s.teammates[id]?.all
 h.guides=Object.fromEntries(Object.entries(s.guides[id]||{}).map(([lane,g])=>[lane,{...g.all,core:s.builds[id]?.[lane]?.all||[]}]))
 for(const [l,g] of Object.entries(h.guides)){
 if(!g.items?.length||!g.talents?.length){delete h.guides[l];pending.push(h.ru+' ('+l+')');continue}
 g.spell??=g.core.find(x=>x.spell)?.spell
 g.emblem??=g.core.find(x=>x.emblem)?.emblem
 }
 h.lanes=h.lanes.filter(l=>h.guides[l])
 icon(h,visuals.heroes[id]?.icon)
 if(!h.stats.hp1||!h.skills?.length)throw Error(id)
}
const patches=mainNotes(p)
const data={pending,date:s.rankings.measuredAt,sync:sync.date,heroes,items,patches}
if(heroes.length<133||items.length<95||!patches.length||heroes.filter(h=>h.rate).length<125)throw Error('Неполная выгрузка')

if(!Number.isFinite(Date.parse(data.date))||!Number.isFinite(Date.parse(data.sync)))throw Error('date')
for(const x of [...heroes,...items])if(!/^[a-z0-9-]+$/.test(x.slug))throw Error('slug')
for(const h of heroes){
 if(!h.lanes.length||!h.skills.every(x=>x.description)||!h.lanes.every(l=>h.guides[l]?.items?.length&&h.guides[l]?.talents?.length))throw Error(h.slug)
}
if(patches.some(p=>!/^https:\/\//.test(p.link)||!Array.isArray(p.adjustments)))throw Error('patch')
return enrichPatches(data,p)
}
const dbKey='mlbb-main-db-v8'
function guardSnapshot(n){
 if(!n||!(Date.parse(n.date)>=Date.parse(DB.date))||!(Date.parse(n.sync)>=Date.parse(DB.sync))||!(n.patches[0].date>=DB.patches[0].date))throw Error('old')
 if(!DB.heroes.every(h=>n.heroes.some(y=>y.slug===h.slug))||!n.items.length||!n.patches.every(x=>/^https:\/\//.test(x.link)&&!/advanced|test.server/i.test(x.link)))throw Error('partial')
}
if(typeof window!=='undefined'){
 try{
 const saved=JSON.parse(localStorage.getItem(dbKey))
 if(saved){saved.patches=combineNotes(saved.patches,DB.patches);guardSnapshot(saved);for(const h of saved.heroes){const known=DB.heroes.find(x=>x.slug===h.slug);if(known)h.ru=known.ru}globalThis.DB=saved}
 }catch{}
}



