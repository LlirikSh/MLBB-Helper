const channelRoot=(()=>{
 if(!globalThis.MLBB_BASE)return ''
 try{
 const u=new URL(MLBB_BASE)
 if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname)))return ''
 if(u.search||u.hash||u.username||u.password)return ''
 return u.href.replace(/\/+$/,'')+'/'
 }catch{return ''}
})()
let channelStatus='',channelRev=''
if(channelRoot){
 globalThis.PRO_URL=channelRoot+'data/pro.json'
 try{
 const cached=JSON.parse(localStorage.getItem('mlbb-channel'))
 if(cached?.root===channelRoot&&cached.patch===DB.patches[0].version&&cached.date===DB.date&&cached.pro===PRO.date){
 channelStatus=cached.status
 channelRev=cached.rev
 }
 }catch{}
 document.addEventListener('error',e=>{
 const i=e.target
 if(i.tagName!=='IMG'||i.dataset.retry)return
 const path=i.getAttribute('src')||''
 if(!/^img\/[a-z0-9-]+\.webp$/.test(path))return
 i.dataset.retry='1'
 i.onload=()=>i.hidden=false
 i.src=channelRoot+path
 },true)
}
function updateSummary(){
 const msg=channelRoot?'Общий источник · '+new URL(channelRoot).hostname:globalThis.MLBB_BASE?'Проверьте адрес в config.js':'Прямые запросы · общий источник не настроен'
 return '<p class="channel">'+esc(msg)+'<br>'+esc(channelStatus||'Проверка при открытии и каждые 3 часа')+'</p>'
}
async function fromChannel(){
 const read=async file=>(await pull(channelRoot+'channel/'+file)).json()
 const index=await read('latest.json')
 if(index.schema!==1||!Number.isFinite(Date.parse(index.rev))||index.rev<channelRev)throw Error('version')
 if(index.rev===channelRev)return 'Новых выпусков нет. '+channelStatus
 const x=await read('snapshot.json')
 if(x.schema!==1||x.rev!==index.rev||x.db.patches[0].version!==index.patch)throw Error('incomplete')
 const n=x.db,f=x.feeds
 n.patches=combineNotes(n.patches,DB.patches)
 guardSnapshot(n)
 if(!validPros(x.pro)||!Array.isArray(x.pro.rows)||!DB.items.every(i=>n.items.some(j=>j.slug===i.slug))||
 !n.heroes.every(h=>/^[a-z0-9-]+$/.test(h.slug)&&h.skills?.length&&h.lanes?.length&&h.lanes.every(l=>h.guides[l]?.items?.length&&h.guides[l]?.talents?.length))||
 !n.items.every(i=>/^[a-z0-9-]+$/.test(i.slug))||
 !n.patches.every(p=>Array.isArray(p.adjustments)&&p.parts&&typeof p.body==='string')||
 !f.core?.tables||!f.wiki?.versions||!f.counters?.pairs)throw Error('invalid')
 for(const d of Object.keys(windowsML)){
 if(!validTable(f.moon[d].tables.all))throw Error('table')
 if(f.moon[d].date<FEEDS.moon[d].date)f.moon[d]=FEEDS.moon[d]
 }
 for(const k of ['core','counters','wiki'])if(f[k].date<FEEDS[k].date)f[k]=FEEDS[k]
 const old=DB.patches[0].version
 globalThis.DB=n;globalThis.FEEDS=f;globalThis.PRO=x.pro
 results=x.report||{}
 if(old!==n.patches[0].version)patchFilter='all'
 rebuildTables()
 channelRev=x.rev
 const failures=Object.keys(results).filter(k=>results[k]===false)
 channelStatus='Выпуск от '+new Date(x.rev).toLocaleString('ru')+' · патч '+n.patches[0].version+' · сборок '+PRO.rows.length+(failures.length?' · сохранены прежние данные для '+failures.join(', '):'')
 proMessage='Сборки от '+day(PRO.date)
 try{
 localStorage.setItem(dbKey,JSON.stringify(n))
 localStorage.setItem('pro-v1',JSON.stringify(PRO))
 if(!saveFeeds())throw Error('quota')
 localStorage.setItem('mlbb-channel',JSON.stringify({root:channelRoot,rev:x.rev,status:channelStatus,patch:n.patches[0].version,date:n.date,pro:PRO.date}))
 }catch{channelStatus+=' · не удалось сохранить копию на устройстве'}
 return (old===n.patches[0].version?'Проверено. ':'Новый патч '+old+' → '+n.patches[0].version+'. ')+channelStatus
}
