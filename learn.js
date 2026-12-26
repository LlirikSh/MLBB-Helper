function selectList(id,options,current,placeholder=''){
 return '<select id="'+id+'" name="'+id+'" aria-label="'+esc(placeholder||id)+'">'+(placeholder?'<option value="">'+esc(placeholder)+'</option>':'')+options.map(([k,label])=>'<option value="'+esc(k)+'" '+(current===k?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select>'
}
const heroOptions=()=>DB.heroes.map(h=>[h.slug,h.ru+' · '+phaseLabel(h)]).sort((a,b)=>a[1].localeCompare(b[1],'ru'))
const pretty=n=>Number.isFinite(n)?Number(n.toFixed(2)).toLocaleString('ru'):'—'
const mean=values=>values.length?values.reduce((s,n)=>s+n,0)/values.length:NaN
let compareIds=['miya','layla'],partnerId='',compareRank='all',compareDays='7'
function compareView(){
 const {rows,date,source}=tableFor(compareDays,compareRank)
 const selected=compareIds.map(id=>H[id]).filter(Boolean)
 const stats=[['winRate','Победы'],['pickRate','Выбор'],['banRate','Баны']]
 const ratings=[['difficulty','Сложность'],['offense','Атака'],['durability','Выживаемость'],['abilityEffects','Эффекты навыков']]
 function block(h,i){
 const pair=partnerId&&pairSource(h,H[partnerId],compareRank)
 const row=rows[h.slug]
 const metrics=stats.map(([,label],j)=>[label,row?pct(row[j]):'—']).concat(ratings.map(([key,label])=>[label,h.ratings[key]!=null?h.ratings[key]+'/10':'—']))
 return '<article>'+selectList('compare'+i,heroOptions().filter(([k])=>k===h.slug||(!compareIds.includes(k)&&k!==partnerId)),h.slug)+'<div class="headline">'+heroBtn(h)+(selected.length>2?btn('data-removehero="'+i+'"','Убрать'):'')+'</div><small>'+roles(h)+' · '+h.lanes.map(t).join(', ')+'</small>'+phasePanel(h,true)+metrics.map(([label,value])=>'<div class="line">'+label+'<b>'+value+'</b></div>').join('')+'<p>Мобильность · '+(h.specialties.some(x=>['Chase','Charge'].includes(x))?'Рывки или преследование':'Нет метки')+'<br>Контроль · '+(h.specialties.some(x=>['Control','Crowd Control'].includes(x))?'Отмечен':'Нет метки')+'</p>'+(partnerId?'<p>'+inlineEntity(H[partnerId])+' · '+gamePairs(h,H[partnerId])+' · '+(pair==='guide'?'Синергия по справочнику':pair?'Есть статистика дуо':'Нет данных о паре')+'</p>'+pairReport(h,H[partnerId]):'')+'<h3>Победы по длительности</h3>'+(h.duration?.[compareRank]||[]).map(x=>'<div class="line">'+x.from+(x.to?'–'+x.to:'+')+' мин <b>'+pct(x.winRate)+'</b></div>').join('')+'</article>'
 }
 main.innerHTML='<div class="headline"><h1>Сравнение героев</h1>'+(compareIds.length<4?btn('id="addCompare"','+ Герой','on'):'')+'</div><div class="filters controls">'+selectList('compareRank',Object.entries({all:'Все ранги',...tierNames}),compareRank)+selectList('compareDays',Object.keys(windowsML).map(k=>[k,k+' дн.']),compareDays)+selectList('partnerId',heroOptions().filter(([k])=>!compareIds.includes(k)&&H[k].lanes.includes('Roam')),partnerId,'Выберите роумера')+'</div><p>'+source+' · '+day(date)+' · Оценки из 10 и специализации по справочнику MLBBDex. Отсутствие метки не исключает наличие навыка.</p><div class="comparison">'+selected.map(block).join('')+'</div><small>Длительность матчей и дуо — срез MLBBDex для ранга, без фильтра по дням. Винрейт завершившихся игр не измеряет силу героя на конкретной минуте.</small>'
 selected.forEach((h,i)=>$('#compare'+i).onchange=e=>{compareIds[i]=e.target.value;compareView()})
 $('#compareRank').onchange=e=>{compareRank=e.target.value;compareView()}
 $('#compareDays').onchange=e=>{compareDays=e.target.value;compareView()}
 $('#partnerId').onchange=e=>{partnerId=e.target.value;compareView()}
}
let analyzedVersion='',onlyPersonal=true
function patchDelta(h,p){
 const series=h.history
 if(!series)return null
 const index=(Date.parse(p.date)-Date.parse(series.start))/86400000
 if(!Number.isInteger(index)||index<7)return null
 const values=['winRate','pickRate','banRate'].map(key=>{
 const arr=series[key]||[],left=arr.slice(index-7,index),right=arr.slice(index+1,index+8)
 if(left.length!==7||right.length!==7||![...left,...right].every(Number.isFinite))return null
 return {before:mean(left),after:mean(right)}
 })
 return values.every(Boolean)?values:null
}
function personalPatch(){
 const p=DB.patches.find(x=>x.version===analyzedVersion)||DB.patches[0]
 const affected=new Set([...DB.heroes.filter(personal).map(h=>h.slug)])
 const heroes=DB.heroes.filter(h=>!onlyPersonal||affected.has(h.slug))
 const changes=p.parts?.items||[]
 function report(h){
 const adj=p.adjustments.find(a=>a.slug===h.slug)
 const gear=changes.filter(a=>a.slug&&(Object.values(h.guides).some(g=>g.items.map(match).includes(a.slug))))
 if(!onlyPersonal&&!adj&&!gear.length)return ''
 const trend=patchDelta(h,p)
 return '<details class="impact"><summary>'+inlineEntity(h)+stageBadge(h)+' '+(adj?mark(adj.type):'')+(gear.length?' · проверьте сборку':'')+'</summary>'+(adj?'<p>'+illustrated(p.adjustments.find(a=>a.slug===h.slug&&a.intro)?.intro||'Подробности ниже в балансе героев.')+'</p>':'<p>Прямых правок героя в списке нет.</p>')+gear.map(a=>'<p>'+inlineEntity(I[a.slug])+' '+mark(a.type)+' · '+'из гайда'+'</p>'+notes(a.body)).join('')+(trend?trend.map(({before,after},i)=>'<div class="line">'+['Победы','Выбор','Баны'][i]+' <span>'+pct(before)+' → '+pct(after)+' ('+(after>before?'+':'')+pretty(after-before)+' п. п.)</span></div>').join(''):'<small>Нет полных семидневных периодов для сравнения.</small>')+'</details>'
 }
 const rates=heroes.map(h=>({h,d:patchDelta(h,p)})).filter(x=>x.d)
 const top=i=>rates.filter(x=>x.d[i].after>x.d[i].before).sort((a,b)=>(b.d[i].after-b.d[i].before)-(a.d[i].after-a.d[i].before)).slice(0,3).map(({h,d})=>inlineEntity(h)+' +'+pretty(d[i].after-d[i].before)+' п. п.').join(' · ')||'Нет данных о росте'
 return '<details id="impact"><summary>Влияние патча на героев и сборки</summary><div class="filters controls">'+selectList('impactVersion',DB.patches.map(x=>[x.version,'Патч '+x.version]),p.version)+btn('id="myImpact"',onlyPersonal?'Показать всех':'Только мои герои')+'</div><p>'+day(p.date)+' · '+(onlyPersonal?'Мой пул':'Все герои')+'</p>'+(!heroes.length?'<p>Отметьте героя в каталоге.</p>':'<small>MLBBDex · все ранги. Среднее дневных процентов за 7 дней до и 7 после патча без дня выхода. Причину изменения статистика не устанавливает.</small><p>Рост побед · '+top(0)+'</p><p>Рост банов · '+top(2)+'</p>'+heroes.map(report).join(''))+'</details>'
}
function bindPatch(){
 $('#impactVersion').onchange=e=>{analyzedVersion=e.target.value;historyView();$('#impact').open=true}
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('button')
 if(!el)return
 const d=el.dataset
 if(el.id==='addCompare'){compareIds.push(DB.heroes.find(h=>!compareIds.includes(h.slug)&&h.slug!==partnerId).slug);compareView()}
 if(d.removehero!==undefined){compareIds.splice(+d.removehero,1);compareView()}
 if(el.id==='myImpact'){onlyPersonal=!onlyPersonal;historyView();$('#impact').open=true}
})
