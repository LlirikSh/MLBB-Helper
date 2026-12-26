const proAlias={"Athena's Shield":"athena-s-shield","Berserker Fury":"berserker-s-fury","Haas Claws":"haas-claws","Tome Of Evil":"tome-of-evil","Magic Boots":"magic-shoes"}
function proKey(n){return proAlias[n]||Object.values(I).find(x=>x.name===n)?.slug}
function proItem(k){return I[k]||{slug:'athena-s-shield',ru:'Щит Афины'}}
function proGear(keys,why={}){
 return '<div class="gear">'+keys.map(k=>btn(I[k]?'data-h="'+k+'"':'disabled',pic(proItem(k))+'<b>'+esc(proItem(k).ru)+'</b><small>'+esc(why[k]||'')+'</small>','card'+(why[k]?' projected':''))).join('')+'</div>'
}
function proKit(r){
 const spell=r.spell.endsWith('Retribution')?'Retribution':r.spell
 return kit({...r,spell,emblem:r.emblem==='Common'?'All':r.emblem})+(spell!==r.spell?'<small>'+esc(r.spell)+'</small>':'')
}
function evidenceBuild(h,r){
 const ks=r.items.map(proKey),patch=DB.patches[0]
 if(ks.some((k,i)=>!allowed(h.slug,k,ks.slice(0,i))))return '🔴 Есть несовместимые или архивные предметы'
 const changed=DB.patches.filter(p=>p.version.localeCompare(r.patch,'en',{numeric:true})>0)
 if(changed.some(p=>p.adjustments.some(a=>a.slug===h.slug)||p.parts.items?.some(a=>ks.includes(a.slug))||['talents','spells'].some(c=>p.parts[c]?.some(a=>[r.emblem,r.spell,...r.talents].some(n=>(a.title+' '+a.body).toLowerCase().includes(n.toLowerCase()))))))return '🟠 После матча были правки героя или комплекта'
 return patch.version===r.patch?'🟢 Версия совпадает с основным сервером':'🟡 Другая версия турнира · сверьте с патчем '+patch.version
}
function forecast(h,line,r,enemies=[],adapt=false){
 const inventory=r.items.map(proKey),list=[],why={},components=[]
 const boot=k=>I[k]?.category==='Movement'
 const part=k=>I[k]&&Object.values(I).some(i=>!i.old&&i.recipe.includes(I[k].name))
 const add=(k,note)=>{
 if(list.length===6||!allowed(h.slug,k,list)||boot(k)&&list.some(boot)||part(k))return
 list.push(k);if(note)why[k]=note
 }
 const plan=planMatch(h,line,enemies,adapt?matchState:'even',adapt?focusEnemy:'')
 const target=plan.builds[adapt?mode:1]
 if(h.slug==='floryn')add('lantern-of-hope','Пассивный навык')
 inventory.filter(part).forEach(k=>components.push(k))
 const finished=inventory.filter(k=>I[k]&&!part(k))
 const shoes=finished.find(boot)||target.list.find(boot)
 add(shoes,finished.includes(shoes)?'':'Обувь по роли')
 if(adapt&&enemies.length)for(const k of target.list.filter(k=>/Против|Защита от/.test(target.why[k])))add(k,target.why[k])
 finished.forEach(k=>add(k))
 const player=r.title.split(' ').pop()
 const others=PRO.rows.filter(x=>x.hero===h.slug&&x.id!==r.id&&x.patch===r.patch)
 const candidates=new Set([...others.flatMap(o=>o.items.map(proKey)),...target.list,...popularBuild(h,line).items])
 const scores=[...candidates].filter(k=>I[k]&&!part(k)).map(k=>{
 const uses=others.filter(o=>o.items.map(proKey).includes(k))
 const personal=uses.filter(o=>o.title.split(' ').pop()===player)
 const piece=components.find(c=>I[k].recipe.includes(I[c].name))
 const reason=[personal.length?'У этого игрока в других матчах · '+personal.length:uses.length?'В других матчах героя · '+uses.length+'/'+others.length:'',target.list.includes(k)?target.why[k]:''].filter(Boolean).join(' · ')
 return {k,piece,score:personal.length*50+uses.length+(target.list.includes(k)?5:0),reason}
 }).sort((a,b)=>b.score-a.score)
 for(const c of components){
 for(const x of scores.filter(x=>x.piece===c)){
 const n=list.length
 add(x.k,'Из компонента «'+I[c].ru+'»'+(x.reason?' · '+x.reason:''))
 if(list.length>n)break
 }
 }
 for(const x of scores)add(x.k,x.reason||'По гайду линии')
 for(const b of plan.builds)for(const k of b.list)add(k,b.why[k])
 return {list,why,removed:finished.filter(k=>!list.includes(k)),components}
}
function proCard(h,line,r,enemies){
 const base=forecast(h,line,r,enemies),changed=forecast(h,line,r,enemies,true)
 const actual=r.items.map(proKey)
 const alt=changed.removed.map(k=>inlineEntity(I[k])).join(', ')
 return '<p><b>'+esc(r.title)+'</b><br>'+esc(r.match)+'<br>Патч турнира '+esc(r.patch)+' · публикация '+day(r.published)+' · <a target="_blank" rel="noopener" href="https://molebuild.com/en/builds/'+r.id+'">MoleBuild ↗</a></p><p>'+esc(evidenceBuild(h,r))+'</p><h4>В матче · '+actual.length+' из 6</h4>'+proGear(actual)+proKit(r)+'<small>Показаны слоты инвентаря. Порядок покупок и линия игрока не подтверждены.</small>'+
 (Object.keys(base.why).length?'<h4>Прогноз до полного комплекта · '+t(line)+'</h4><small>Пунктиром отмечены предположения. Компоненты заменяются готовыми предметами.</small>'+proGear(base.list,base.why):'')+
 (enemies.length?'<h4>Адаптация под ваш драфт</h4>'+proGear(changed.list,changed.why)+(alt?'<p>Вместо '+alt+'</p>':'')+'<small>Сохранены подходящие предметы игрока. Учтены противники и выбранный режим. Эмблема и заклинание показаны для исходного матча.</small>':'')
}
function proPanel(h,line,draft=false){
 const rows=PRO.rows.filter(x=>x.hero===h.slug)
 return '<section class="pros" data-hero="'+h.slug+'" data-lane="'+line+'" data-draft="'+Number(draft)+'"><div class="headline"><b>Источники сборок</b>'+btn('data-syncpro="1"','Обновить сборки')+'</div><small class="prostate">'+esc(proMessage||'Проверка базы · '+day(PRO.date))+'</small><div class="filters">'+['Киберспорт · '+rows.length,'Топ-100 мира','Мета','Адаптивная'].map((v,i)=>btn('data-sourcebuild="'+i+'"',v,i===0?'on':'')).join('')+'</div><div class="probody">'+proContent(h,line,draft,0)+'</div></section>'
}
function proContent(h,line,draft,index,id){
 const enemies=draft?slots.slice(1).map(k=>H[k]).filter(Boolean):[]
 if(index===1)return records100(h)||'<p>Нет подтверждённых комплектов топ-100 для этого героя. Рейтинг показывает очки героя без инвентаря.</p><a target="_blank" rel="noopener" href="https://mlbbhub.com/heroes/'+h.slug+'">Рейтинг MLBB Hub ↗</a>'
 if(index===2)return buildPreview(h,line,true)
 if(index===3){
 const a=planMatch(h,line,enemies,draft?matchState:'even',draft?focusEnemy:'')
 const b=a.builds[draft?mode:1]
 return '<p>'+b.title+' · противников '+enemies.length+'</p>'+proGear(b.list,b.why)+kit(a.g)
 }
 const rows=PRO.rows.filter(x=>x.hero===h.slug)
 if(!rows.length)return '<p>Нет подтверждённых турнирных матчей. Доступны мета и адаптивная сборка.</p>'
 const r=rows.find(x=>x.id===id)||rows[0]
 return '<select aria-label="Матч" class="progame">'+rows.map((x,i)=>'<option value="'+x.id+'" '+(r===x?'selected':'')+'>'+esc(x.title+' · '+x.patch+' · №'+(i+1))+'</option>').join('')+'</select>'+proCard(h,line,r,enemies)
}
let proMessage=''
function drawPro(section,n,id){
 section.querySelectorAll('[data-sourcebuild]').forEach(x=>x.classList.toggle('on',+x.dataset.sourcebuild===n))
 section.querySelector('.probody').innerHTML=proContent(H[section.dataset.hero],section.dataset.lane,section.dataset.draft==='1',n,id)
}
document.addEventListener('change',e=>{if(e.target.matches('.progame'))drawPro(e.target.closest('.pros'),0,e.target.value)})
document.addEventListener('click',async e=>{
 const b=e.target.closest('button'),p=b?.closest('.pros')
 if(!p)return
 if(b.dataset.sourcebuild!==undefined)drawPro(p,+b.dataset.sourcebuild)
 if(b.dataset.syncpro){b.disabled=true;await updatePros();b.disabled=false;p.outerHTML=proPanel(H[p.dataset.hero],p.dataset.lane,p.dataset.draft==='1')}
})
function validPros(d){
 return (!d?.world||Array.isArray(d.world)&&d.world.every(r=>Array.isArray(r.items)&&r.items.length===6&&Array.isArray(r.talents)&&r.talents.length===3&&[r.spell,r.emblem,...r.talents].every(v=>typeof v==="string")))&&d?.rows?.length&&Date.parse(d.date)>=Date.parse(PRO.date)&&d.rows.every(r=>/^[a-f0-9-]{36}$/.test(r.id)&&H[r.hero]&&r.items?.length&&r.items.length<=6&&r.items.every(proKey)&&r.talents.length===3&&/^\d+\.\d+\.\d+[a-z]?$/.test(r.patch)&&[r.title,r.patch,r.spell,r.emblem,...r.talents].every(v=>typeof v==='string'&&v.length<200))
}
try{const d=JSON.parse(localStorage.getItem('pro-v1'));if(validPros(d))globalThis.PRO=d}catch{}
let pendingPro
async function updatePros(){
 if(pendingPro)return pendingPro
 const status=s=>{proMessage=s;document.querySelectorAll('.prostate').forEach(x=>x.textContent=s)}
 pendingPro=(async()=>{
 status('Проверяю сборки…')
 try{
 const r=await pull(globalThis.PRO_URL||'data/pro.json')
 const data=await r.json()
 if(!validPros(data))throw Error()
 globalThis.PRO=data
 let note=''
 try{localStorage.setItem('pro-v1',JSON.stringify(data))}catch{note=' · только до закрытия'}
 status('Турнирных карточек · '+data.rows.length+' · база от '+day(data.date)+note)
 }catch{status('Сервер сборок недоступен или копия старее. Сохранена база от '+day(PRO.date))}
 })()
 try{await pendingPro}finally{pendingPro=null}
}
function gamePairs(a,b){
 const same=new Set(PRO.rows.filter(x=>x.hero===a.slug&&x.match&&x.title.split(' ').pop().includes('.')).map(x=>x.match+'|'+x.title.split(' ').pop().split('.')[0]))
 const found=PRO.rows.filter(x=>x.hero===b.slug&&x.match&&same.has(x.match+'|'+x.title.split(' ').pop().split('.')[0]))
 return found.length?'Вместе в турнирах · '+new Set(found.map(r=>r.match)).size:''
}
function purchaseRoute(h,b,plan){
 const keys=b.list.filter(k=>I[k].price)
 const start=shoppingPlan(keys[0],new Set(),0,6).cheapest?.x
 const first=keys.find(k=>I[k].category!=='Movement')
 const spare=plan.builds[2].list.find(k=>!keys.includes(k)&&I[k].category==='Defense'&&allowed(h.slug,k,keys.slice(0,-1)))
 const last=keys.at(-1)
 return '<details class="route"><summary>Порядок закупки · '+(matchState==='behind'?'отставание':matchState==='ahead'?'преимущество':'равная игра')+'</summary><p>Старт · '+inlineEntity(start||I[keys[0]])+' → первый ключевой предмет · '+inlineEntity(I[first])+'</p>'+proGear(keys,Object.fromEntries(keys.map((k,i)=>[k,'Шаг '+(i+1)])))+(spare&&last!==first&&last!==plan.guard&&I[last].category!=='Movement'?'<p>Если все слоты заняты и нужна защита, можно заменить '+inlineEntity(I[last])+' на '+inlineEntity(I[spare])+'. Сначала проверьте, хватит ли золота после продажи.</p>':'<p>При полных слотах сохраните комплект, пока нет конкретной угрозы для замены.</p>')+'</details>'
}
function records100(h){
 const rows=(PRO.world||[]).filter(r=>r.hero===h.slug&&r.rank>=1&&r.rank<=100&&r.patch===DB.patches[0].version&&r.items.every(proKey)&&/^https:\/\//.test(r.url))
 if(!rows.length)return ''
 return rows.map(r=>'<h4>№ '+Number(r.rank)+' · '+esc(r.player)+'</h4><small>'+esc(r.patch)+' · '+day(r.date)+' · <a target="_blank" rel="noopener" href="'+esc(r.url)+'">Источник</a></small>'+proGear(r.items.map(proKey))+proKit(r)).join('')
}
function pairReport(a,b){
 const byGame=new Map()
 for(const r of PRO.rows){
 if(!r.match)continue
 const key=r.match+'|'+r.title.split(' ').pop().split('.')[0]
 if(!byGame.has(key))byGame.set(key,[])
 byGame.get(key).push(r)
 }
 const pairs=[...byGame.values()].filter(rs=>rs.some(x=>x.hero===a.slug)&&rs.some(x=>x.hero===b.slug))
 if(!pairs.length)return '<p>Совместных матчей в турнирной выборке нет.</p>'
 const rows=pairs[0]
 return '<details><summary>Совместные игры · '+pairs.length+'</summary><p>'+esc(rows[0].match)+'</p>'+[a,b].map(h=>{
 const r=rows.find(x=>x.hero===h.slug)
 return '<h4>'+inlineEntity(h)+stageBadge(h)+'</h4><a target="_blank" rel="noopener" href="https://molebuild.com/en/builds/'+r.id+'">'+esc(r.title)+'</a>'+proGear(r.items.map(proKey))+proKit(r)
 }).join('')+'<small>Показана последняя доступная пара комплектов. Результат матча не указан, винрейт не рассчитан.</small></details>'
}
