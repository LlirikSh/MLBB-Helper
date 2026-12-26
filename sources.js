const windowsML={1:2756567,3:2756568,7:2756569,15:2756565,30:2756570}
const levelML={101:'all',5:'epic',6:'legend',7:'mythic',8:'honor',9:'glory'}
const canonical=k=>k==='change'?'chang-e':k==='xborg'?'x-borg':k
async function pull(url,options={}){
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(16000),...options})
 if(!r.ok)throw Error('HTTP '+r.status)
 return r
}
function validTable(t){
 return Object.keys(t).length>=125&&Object.values(t).every(row=>row.length===3&&row.every(v=>Number.isFinite(v)&&v>=0&&v<=100))
}
async function officialPeriod(days,heroes){
 const map=new Map(heroes.map(h=>[h.name,h.slug]))
 const tables={},dates=[]
 for(let pageIndex=1;pageIndex<=3;pageIndex++){
 const url='https://api.gms.moontontech.com/api/gms/source/2669606/'+windowsML[days]
 const req={pageSize:500,pageIndex,filters:[{field:'match_type',operator:'eq',value:0}],sorts:['bigrank','main_heroid'].map(field=>({data:{field,order:'desc'},type:'sequence'})),fields:['bigrank','main_hero','main_hero_appearance_rate','main_hero_ban_rate','main_hero_win_rate','main_heroid','_updatedAt']}
 const response=await pull(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(req)})
 const {data}=await response.json()
 for(const {_updatedAt,data:x} of data.records){
 const level=levelML[x.bigrank],id=map.get(x.main_hero.data.name)
 if(!level||!id)continue
 dates.push(_updatedAt)
 const row=[x.main_hero_win_rate,x.main_hero_appearance_rate,x.main_hero_ban_rate]
 if(row.some(v=>!Number.isFinite(v)))continue
 ;(tables[level]??={})[id]=row.map(v=>Math.round(v*10000)/100)
 }
 if(data.records.length<500)break
 }
 for(const level of Object.values(levelML))if(!validTable(tables[level]||{}))throw Error('Incomplete '+days+' '+level+' '+Object.keys(tables[level]||{}).length)
 return {tables,date:new Date(Math.max(...dates)).toISOString()}
}
async function coreData(){
 const html=await (await pull('https://mlbbcore.com/rankings/')).text()
 const raw=JSON.parse(html.match(/id="rk-data"[^>]*>([^<]+)/)[1]),tables={}
 for(const days of Object.keys(windowsML))for(const [id,level] of Object.entries(levelML)){
 const t={}
 for(const [key,,,w,p,b] of raw.d[days+':'+id].r)t[canonical(key)]=[w,p,b]
 if(!validTable(t))throw Error('Core table')
 ;(tables[days]??={})[level]=t
 }
 return {tables,date:new Date(raw.sd.at(-1)).toISOString(),trend:Object.fromEntries(Object.entries(raw.d7).map(([k,v])=>[canonical(k),v[1]]))}
}
async function counterData(heroes){
 const url='https://api.gms.moontontech.com/api/gms/source/2669606/'+windowsML[7]
 const req={pageSize:150,pageIndex:1,filters:[{field:'bigrank',operator:'eq',value:'101'},{field:'match_type',operator:'eq',value:0}],sorts:[{data:{field:'main_hero_win_rate',order:'desc'},type:'sequence'}],fields:['main_hero','data.sub_hero','main_heroid','_updatedAt']}
 const response=await pull(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(req)})
 const {data:{records}}=await response.json()
 const byName=new Map(heroes.map(h=>[h.name,h.slug]))
 const ids=new Map(records.map(({data:x})=>[x.main_heroid,byName.get(x.main_hero.data.name)]))
 const pairs={}
 for(const {data:x} of records){
 const main=ids.get(x.main_heroid)
 if(!main)continue
 for(const y of x.sub_hero){
 const other=ids.get(y.heroid)
 if(other&&other!==main&&Number.isFinite(y.increase_win_rate)&&y.increase_win_rate>0&&y.increase_win_rate<=1)
 pairs[main+'|'+other]=Math.round(y.increase_win_rate*10000)/100
 }
 }
 if(Object.keys(pairs).length<500)throw Error('Incomplete Moonton matchups')
 return {date:new Date(Math.max(...records.map(x=>x._updatedAt))).toISOString(),pairs}
}
async function wikiData(patches){
 const titles=patches.map(p=>'Patch Notes '+p.version)
 const r=await pull('https://mobilelegends.fandom.com/api.php?origin=*&action=query&format=json&prop=revisions&rvprop=timestamp&titles='+encodeURIComponent(titles.join('|')))
 const pages=Object.values((await r.json()).query.pages).filter(x=>x.revisions?.length)
 if(!pages.length)throw Error('Wiki')
 return {versions:pages.map(x=>x.title.replace('Patch Notes ','')),date:new Date().toISOString()}
}
async function syncFeeds(db,prior={},notify=()=>{}){
 const next={...prior,moon:{...prior.moon}},report={}
 async function job(key,get){
 try{
 const result=await get()
 if(!result)throw Error(key)
 const group=windowsML[key]?next.moon:next
 const old=group[key]
 if(old?.date>result.date)throw Error('older')
 if(windowsML[key]&&old?.date){
 if(old.date.slice(0,10)<result.date.slice(0,10)){
 result.previous={date:old.date,tables:Object.fromEntries(Object.entries(old.tables).map(([l,t])=>[l,Object.fromEntries(Object.entries(t).map(([k,x])=>[k,x[0]]))]))}
 }else result.previous=old.previous
 }
 group[key]=result
 report[key]=true
 }catch(err){report[key]=false;if(typeof window==='undefined')console.warn(key,err.message)}
 notify(key,report[key])
 }
 await Promise.all([job('core',coreData),job('wiki',()=>wikiData(db.patches)),job('counters',()=>counterData(db.heroes))])
 const queue=Object.keys(windowsML)
 async function worker(){while(queue.length){const d=queue.shift();await job(d,()=>officialPeriod(d,db.heroes))}}
 await Promise.all([worker(),worker()])
 return {next,report}
}

globalThis.syncFeeds=syncFeeds
const feedsKey='mlbb-feeds-2'
if(typeof window!=='undefined'){
 try{
 const cache=JSON.parse(localStorage.getItem(feedsKey))
 if(cache){
 for(const key of ['core','counters','wiki'])if(cache[key]?.date>FEEDS[key]?.date)FEEDS[key]=cache[key]
 for(const k of Object.keys(windowsML))if(cache.moon[k]?.date>=FEEDS.moon[k]?.date)FEEDS.moon[k]=cache.moon[k]
 }
 }catch{}
}
function tableFor(days,level){
 const official=FEEDS.moon[days],core=FEEDS.core
 const backup=core?.tables?.[days]?.[level]
 const useOfficial=official?.tables[level]&&(!backup||official.date>=core.date)
 if(useOfficial)return {rows:official.tables[level],date:official.date,source:'Moonton',prev:official.previous}
 if(backup)return {rows:backup,date:core.date,source:'MLBB Core'}
 return {rows:{},date:DB.date,source:'Нет данных'}
}
function fillRatings(db){
 for(const level of Object.values(levelML)){
 const {rows}=tableFor(7,level)
 for(const h of db.heroes)if(rows[h.slug]){
 const [winRate,pickRate,banRate]=rows[h.slug]
 h.meta[level]={winRate,pickRate,banRate}
 }
 }
}
if(typeof window!=='undefined')fillRatings(DB)
