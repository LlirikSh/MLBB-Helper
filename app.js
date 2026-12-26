const oldNames={"lunox":"Лунокс","kalea":"Калея","barats":"Баратс","silvanna":"Сильванна","fredrinn":"Фредринн","terizla":"Теризла","vale":"Вейл","suyou":"Су Ю","aamon":"Аамон","yu-zhong":"Юй Чжун","yi-sun-shin":"Ли Сун Син","chang-e":"Чанъэ","luo-yi":"Ло И"}
function searchNames(x){return [x.ru,x.name,oldNames[x.slug]].join(' ')}
const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog'), box=$('section')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const dict={All:'Базовая',Mage:'Маг',Tank:'Танк',Fighter:'Боец',Assassin:'Убийца',Support:'Поддержка',Marksman:'Стрелок',Gold:'Золото',Mid:'Центр',Roam:'Роум',Exp:'Опыт',Jungle:'Лес',Defense:'Защита',Attack:'Атака',Magic:'Магия',Movement:'Обувь',Physical:'Физический',Phyiscal:'Физический',Mixed:'Смешанный',Retribution:'Возмездие',Flicker:'Вспышка',Sprint:'Спринт',Vengeance:'Отмщение',Aegis:'Эгида',Purify:'Очищение',Petrify:'Окаменение',Inspire:'Воодушевление',Revitalize:'Исцеление',Arrival:'Прибытие',Execute:'Казнь',Flameshot:'Огненный выстрел',Common:'Базовая'}
const t=x=>dict[x]||esc(x)||'Нет данных',roles=h=>h.roles.map(t).join(' / '),pic=x=>'<img alt="" src="img/'+esc(x.slug)+'.webp">',day=x=>new Date(x).toLocaleDateString('ru')
const tabs=['Контрпики','Герои','Предметы','Мета','Патчи','Сравнение']
let page=0,mode=0,slots=Array(6).fill(''),lane=''
const btn=(a,b,c='')=>'<button '+a+' class="'+c+'">'+b+'</button>'
const opts=(a,v)=>a.map(k=>'<option '+(k===v?'selected':'')+' value="'+esc(k)+'">'+t(k)+'</option>').join('')
function stageBadge(h){
 if(!h?.skills)return ''
 const p=phaseProfiles[h.slug]
 return '<small class="stageTag phase'+(p?.peaks||'unknown')+'" title="Тактическая оценка по механике и гайду">'+(p?'Пик · ':'')+phaseLabel(h)+'</small>'
}
function stageMini(h){
 return pic(h)+'<span class="heroName">'+esc(h.ru)+stageBadge(h)+'</span>'
}
function phasePanel(h,compact=false){
 const p=phaseProfiles[h.slug]
 if(!p)return '<small>Стадии пока не оценены.</small>'
 const labels=['Начало','Середина','Поздняя игра']
 const cells=labels.map((label,j)=>'<div class="'+(p.peaks.includes(j)?'peak':'')+'">'+label+'<small>'+(p.peaks.includes(j)?'★ Пик':'Вне пика')+'</small></div>').join('')
 const line='<div class="phaseScale">'+cells+'</div>'
 if(compact)return '<h3>Стадии игры</h3>'+line+'<small>Оценка по гайду</small>'
 return '<div class="phasePanel"><b>Когда герой особенно силён</b>'+line+'<p>'+p.why+'</p><details><summary>Как играть на каждой стадии</summary>'+labels.map((x,j)=>'<p><b>'+x+'</b> · '+p.advice[j]+'</p>').join('')+'<small>Тактическая оценка MLBB Helper по механикам и гайдам MLBBDex. Начало — борьба за линии, середина — ротации и первые ключевые покупки, поздняя игра — решающие бои с основными предметами. Фарм, состав и патч могут сдвигать пик. Вне пика герой тоже может быть полезен.</small></details></div>'
}
function stagePicker(){
 return '<label class="stageFilter">Пик силы <select aria-label="Пик силы"><option value="">Все стадии</option>'+stageWords.map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('')+'</select><small>Оценка по гайдам</small></label>'
}
function phaseFits(h,val){return !val||phaseProfiles[h.slug]?.peaks.includes(val)}

const heroBtn=h=>btn('data-h="'+h.slug+'"',stageMini(h),'mini')
function links(h){
 return [[h.counter?.editorial?'Силен против · справочник':'Силен против',h.counter?.strong],['Контрпики против '+inlineEntity(h),h.counter?.weak],['Синергия',h.duo]].map(([title,a])=>'<div><h3>'+title+'</h3>'+(a?.filter(x=>H[x.slug]).slice(0,4).map(x=>heroBtn(H[x.slug])).join('')||'Нет данных')+'</div>').join('')
}
function inlineEntity(x,label=x.ru){
 return '<span class="entity">'+pic(x)+esc(label)+'</span>'
}
function itemLabel(n){
 const x=DB.items.find(x=>x.name.toLowerCase()===n.toLowerCase())||I[match(n)]
 if(x)return inlineEntity(x)
 return n==="Athena's Shield"?inlineEntity({slug:'athena-s-shield'},'Щит Афины'):esc(n)
}
let iconLookup
function illustrated(value){
 if(!iconLookup){
 const map=new Map()
 for(const x of [...DB.heroes,...DB.items])for(const name of [x.name,x.ru,oldNames[x.slug]].filter(Boolean))map.set(name,x)
 for(const name of 'Retribution Flicker Sprint Vengeance Aegis Purify Petrify Inspire Revitalize Arrival Execute Flameshot'.split(' ')){
 const icon={slug:kitKey('spells',name)}
 map.set(name,icon);map.set(t(name),icon)
 }
 for(const [name,ru] of Object.entries(talents)){
 const icon={slug:kitKey('talents',name)}
 if(!map.has(name))map.set(name,icon)
 if(!map.has(ru))map.set(ru,icon)
 }
 for(const [name,ru] of Object.entries({Tank:'танка',Mage:'мага',Fighter:'бойца',Support:'поддержки',Marksman:'стрелка',Assassin:'убийцы',All:'базовая'})){
 const icon={slug:kitKey('emblems',name)}
 for(const text of ['Эмблема '+ru,'эмблема '+ru,name+' Emblem'])map.set(text,icon)
 }
 map.set("Athena's Shield",{slug:'athena-s-shield'})
 map.set('Ice Retribution',{slug:'spells-retribution'})
 map.set('Ледяное возмездие',{slug:'spells-retribution'})
 const patterns=[...map.keys()].filter(Boolean).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))
 iconLookup={map,re:new RegExp('(?<![\\p{L}\\p{N}])(?:'+patterns.join('|')+')(?![\\p{L}\\p{N}])','gu')}
 }
 const text=String(value??'').replaceAll('&gt;&gt;','→').replace(/^Лед NERF/m,'Ледяное возмездие NERF')
 let pos=0,html=''
 for(const m of text.matchAll(iconLookup.re)){
 html+=esc(text.slice(pos,m.index))+inlineEntity(iconLookup.map.get(m[0]),oldNames[iconLookup.map.get(m[0]).slug]===m[0]?iconLookup.map.get(m[0]).ru:m[0])
 pos=m.index+m[0].length
 }
 return html+esc(text.slice(pos))
}

function openBox(html){box.innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0}
const familiarity={none:'Без отметки',roster:'В моём списке',fav:'★ Любимый',main:'Хорошо играю',learn:'Учусь',new:'Не умею',locked:'Не куплен'}
let poolOnly=false,matchState='even',focusEnemy='',myPool={},myLevel='beginner'
try{myPool=JSON.parse(localStorage.getItem('helper-pool')||'{}')||{};myLevel=localStorage.getItem('helper-level')||'beginner'}catch{}
function personal(h){return ['roster','main','fav','learn'].includes(myPool[h.slug])}
let poolWarning=''
function levelControls(){
 const mine=DB.heroes.filter(personal)
 if(!mine.length)poolOnly=false
 const info=poolOnly?(page===0?'В рекомендациях участвуют только ваши герои. Соперников и союзников можно выбирать из всей базы.':'В каталоге показаны только ваши герои.'):mine.length?'Показаны все герои. Включите фильтр, чтобы оставить только свой список.':'Выберите героев, которыми играете. Нажмите «Только мои герои», чтобы составить список.'
 return '<div class="filters coaching">'+btn('data-level="beginner"','Новичок',myLevel==='beginner'?'on':'')+btn('data-level="pro"','Профи',myLevel==='pro'?'on':'')+btn('data-mine="yes" aria-pressed="'+poolOnly+'"',(poolOnly?'✓ ':'')+'Только мои герои · '+mine.length,poolOnly?'on':'')+(mine.length?btn('data-editpool="yes"','Изменить список'):'')+'</div><small>'+info+poolWarning+'</small>'+(poolOnly&&page===0?'<div class="mystrip">'+mine.map(heroBtn).join('')+'</div>':'')
}
function editRoster(line=''){
 const pending={...myPool}
 const included=h=>['roster','main','fav','learn'].includes(pending[h.slug])
 openBox('<h2>Выберите своих героев</h2><p>Нажмите на портрет, чтобы добавить героя. Повторное нажатие снимает выбор. Можно отметить несколько героев на разных линиях.</p><div class="row"><input id="poolQuery" aria-label="Поиск героя" placeholder="Имя героя"><select id="poolLane" aria-label="Линия героя"><option value="">Все линии</option>'+opts(lanes,line)+'</select></div><div class="rosterbar">'+btn('id="applyPool"','Сохранить','on')+btn('id="cancelPool"','Отмена')+'</div><div id="rosterGrid" class="grid"></div>')
 const q=$('#poolQuery'),f=$('#poolLane'),grid=$('#rosterGrid')
 grid.previousElementSibling.insertAdjacentHTML('beforebegin',stagePicker())
 const phase=box.querySelector('.stageFilter select')
 const normalize=s=>s.toLowerCase().trim().replaceAll('ё','е')
 function draw(){
 const n=DB.heroes.filter(included).length
 $('#applyPool').textContent=n?'Применить · '+n:'Сохранить пустой список'
 $('#applyPool').disabled=!n&&!DB.heroes.some(personal)
 grid.innerHTML=DB.heroes.filter(h=>phaseFits(h,phase.value)&&(!f.value||h.lanes.includes(f.value))&&normalize(searchNames(h)).includes(normalize(q.value))).sort((a,b)=>a.ru.localeCompare(b.ru,'ru')).map(h=>btn('data-roster="'+h.slug+'" aria-pressed="'+included(h)+'"',pic(h)+'<b>'+esc(h.ru)+'</b>'+stageBadge(h)+'<small>'+h.lanes.map(t).join(' / ')+'</small>'+(included(h)?'<span>✓ Выбран</span>':pending[h.slug]?'<small>'+esc(familiarity[pending[h.slug]])+'</small>':''),'card')).join('')||'<p>Совпадений нет. Измените поиск или линию.</p>'
 }
 grid.onclick=e=>{
 const b=e.target.closest('[data-roster]');if(!b)return
 const k=b.dataset.roster
 if(included(H[k])){if(personal(H[k]))delete pending[k];else if(myPool[k])pending[k]=myPool[k];else delete pending[k]}
 else pending[k]=personal(H[k])?myPool[k]:'roster'
 draw()
 }
 q.oninput=f.onchange=phase.onchange=draw
 $('#cancelPool').onclick=()=>modal.close()
 $('#applyPool').onclick=()=>{
 myPool=pending;poolOnly=DB.heroes.some(personal)
 try{localStorage.setItem('helper-pool',JSON.stringify(myPool));poolWarning=''}catch{poolWarning=' Выбор сохранён только до закрытия страницы.'}
 modal.close();render()
 }
 draw()
}
function noPoolPicks(line){
 const own=DB.heroes.filter(x=>personal(x)&&x.lanes.includes(line))
 const available=own.filter(x=>![...slots,...team,...allies].includes(x.slug))
 const reason=!own.length?'В вашем списке нет героев для этой линии.':!available.length?'Все ваши герои на этой линии уже заняты в драфте или выбраны для дуо.':'У доступных героев из вашего списка нет подтверждённого преимущества или синергии в этом составе.'
 return '<p>'+reason+'</p><div class="filters">'+btn('data-editpool="'+line+'"','Изменить список')+btn('data-mine="yes"','Показать всех')+'</div>'
}
function coach(h){
 const a=h.coach
 if(!a)return ''
 const bullet=arr=>'<ul>'+arr.map(text=>'<li>'+illustrated(text)+'</li>').join('')+'</ul>'
 const sequence=c=>c.steps.map(k=>{
 const j=h.skills.findIndex(s=>s.name===k)
 return j>=0?'<span class="move">'+(h.skills[j].art?pic({slug:h.skills[j].art}):'')+'<small>'+(j?'Навык '+j:'Пассивка')+'</small></span>':'<b class="move">'+(k==='AA'?'Автоатака':k==='?'?'Нет данных':esc(k))+'</b>'
 }).join('<span>→</span>')
 return '<label class="rating">Мой пул <select data-status="'+h.slug+'">'+Object.entries(familiarity).map(([k,v])=>'<option value="'+k+'" '+(myPool[h.slug]===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label><small id="saveNote">В список входят отмеченные, любимые, освоенные и изучаемые герои.</small><details class="guide"><summary>Как играть против · '+esc(h.ru)+'</summary>'+against(h)+'<h4>Уязвимости</h4>'+bullet(a.weaknesses)+'</details><details class="guide"><summary>Гайд и комбинации · сложность '+esc(h.ratings.difficulty)+'/10</summary><p>'+illustrated(a.summary)+'</p><h4>Сильные стороны</h4>'+bullet(a.strengths)+a.combos.map(c=>'<h4>'+(c.type==='teamfight'?'Командный бой':c.type==='laning'?'Линия или фарм':'Комбинация')+'</h4><div class="sequence">'+sequence(c)+'</div><p>'+illustrated(c.description)+'</p>').join('')+'<p class="pre">'+illustrated(a.analysis)+'</p><small>Советы и последовательности из MLBBDex. Проверяйте комбинации в тренировочном режиме после обновлений.</small></details>'
}
function against(h){
 const tips={
 Marksman:'Избегайте затяжного обмена автоатаками. Сближайтесь, когда союзники готовы поддержать атаку.',
 Mage:'Держите дистанцию между союзниками. Перед сближением дождитесь, пока соперник потратит ключевой навык.',
 Fighter:'Сохраняйте путь отхода. Сначала проверьте, можете ли вы выиграть короткий обмен.',
 Assassin:'Следите за флангами. Оставьте защитный навык на момент, когда противник войдёт в бой.',
 Tank:'Не заходите первым в куст без обзора. Следите за тем, кто может поддержать инициацию танка.',
 Support:'Вынудите соперника потратить защитный навык, затем вместе с командой сосредоточьтесь на одной цели.'
 }
 const special={franco:'Держите миньона между собой и Франко. После промаха крюком есть окно для давления. Не подходите вплотную под подавление.',estes:'Избегайте затяжных разменов, пока Эстес лечит команду. Согласуйте с союзниками, кто купит снижение лечения.',tigreal:'Не стойте вплотную к союзникам. Оставьте рывок на случай инициации Тигрила из тумана войны.'}
 return '<p>'+esc(special[h.slug]||tips[h.roles[0]])+'</p><small>'+(special[h.slug]?'Тактический совет':'Общий совет против роли')+' · '+roles(h)+'</small>'
}
let team=[]
function lineup(){
 const members=team.map(k=>H[k])
 const types=new Set(members.map(x=>x.damageType))
 const tags=threatGroups(members)
 const gaps=[]
 if(members.length>=2){
 if(types.size===1&&!types.has('Mixed'))gaps.push('У выбранных союзников один тип урона. Рассмотрите героя с другим типом.')
 if(!tags['Контроль и инициация'].length)gaps.push('В специализациях союзников пока не отмечен контроль. Проверьте, кто сможет начать бой.')
 if(!tags['Танки'].length)gaps.push('Определите, кто будет первым проверять кусты и принимать урон.')
 }
 return '<details id="lineup" '+(team.length?'open':'')+'><summary>Уже выбраны союзники · '+team.length+' / 4</summary><p>Добавьте героев команды. Для ещё не выбранного напарника используйте подбор дуо ниже.</p><div class="filters">'+members.map(h=>btn('data-cut="'+h.slug+'"',stageMini(h)+' ×','mini')).join('')+'</div>'+(team.length<4?btn('id="teamAdd"','+ Добавить союзника'):'')+gaps.map(g=>'<p>'+g+'</p>').join('')+'</details>'
}

function scouting(e){
 if(!e.length)return ''
 const groups=threatGroups(e)
 const beginner=myLevel==='beginner'
 const danger=groups['Контроль и инициация'].length?'Не стойте всей командой в одной точке. Сохраните рывок до начала вражеского контроля.':'Перед выходом за середину линии проверьте, где вражеский лесник и роумер.'
 return '<article class="scout"><h3>Разбор соперников</h3>'+(beginner?'<p>'+danger+(groups['Лечение или щиты'].length?' Обсудите, кто в команде купит предмет против лечения.':'')+'</p>':'')+'<details '+(beginner?'':'open')+'><summary>Типы урона и угрозы</summary>'+Object.entries(groups).filter(([,a])=>a.length).map(([k,a])=>'<p><b>'+k+' · '+a.length+'</b><br>'+a.map(x=>inlineEntity(x)).join(' ')+'</p>').join('')+'<small>Ориентир по специализациям героев. Категории пересекаются и не показывают долю фактического урона.</small></details>'+e.map(x=>'<details><summary>Против '+inlineEntity(x)+'</summary>'+against(x)+'<p>'+illustrated(x.coach?.weaknesses?.[0]||'')+'</p>'+heroBtn(x)+'</details>').join('')+'</article>'
}
function situation(e,plan){
 const {rival,recommended,guard}=plan
 return '<article><h3>Ситуация в матче</h3><div class="filters">'+['Впереди','Игра равная','Отстаём'].map((v,i)=>{const k=['ahead','even','behind'][i];return btn('data-state="'+k+'"',v,matchState===k?'on':'')}).join('')+'</div>'+(e.length?'<p>Кто опаснее всего?</p><div class="filters">'+btn('data-focus="auto"','Вся команда',!rival?'on':'')+e.map(x=>btn('data-focus="'+x.slug+'"',stageMini(x),rival===x?'mini on':'mini')).join('')+'</div>':'')+'<p>Совет · <b>'+plan.builds[recommended].title+'</b>. '+(guard&&(rival||matchState==='behind')?'Раньше купите '+inlineEntity(I[guard])+(rival?' против '+inlineEntity(rival):' для выживания')+'.':matchState==='ahead'?'Используйте преимущество для ускорения покупки атакующих предметов.':'Сохраните баланс урона и выживаемости.')+'</p><small>Можно вручную переключить вариант ниже. Выбор угрозы меняет ситуационную сборку.</small></article>'
}

function detail(x){
 const title='<div class="row">'+pic(x)+'<div><h2>'+esc(x.ru)+'</h2>'+esc(x.name)+'</div></div>'
 if(!x.skills)return openBox(title+'<h3>'+t(x.category)+' · '+(x.price||'Особый предмет')+'</h3>'+[x.summary,x.bonus,x.unique,x.passive,x.active].filter(Boolean).map(y=>'<p>'+illustrated(y)+'</p>').join('')+(x.recipe.length?'Компоненты · '+x.recipe.map(itemLabel).join(', '):'')+itemHistory(x))
 const initial=page===3&&x.lanes.includes(metaLane)?metaLane:x.lanes[0]
 const extra=(page===1?proPanel(x,initial):'')+([1,3].includes(page)?'<div id="profile" data-hero="'+x.slug+'" data-current="'+initial+'">'+profile(x,initial)+'</div>':'')
 const stats={hp:'Здоровье',mana:'Мана',physical_atk:'Физ. атака',physical_def:'Физ. защита',magic_def:'Маг. защита'}
 openBox(title+'<p>'+roles(x)+' · '+x.lanes.map(t).join(', ')+'</p>'+phasePanel(x)+coach(x)+extra+(team.includes(x.slug)||allies.includes(x.slug)?'Ваш напарник':slots.slice(1).includes(x.slug)?'Уже в составе противника':btn('data-use="'+x.slug+'"','Подобрать сборку','on'))+'<h3>Характеристики · уровни 1 / 15</h3>'+Object.entries(stats).map(([k,v])=>'<div class="line">'+v+'<b>'+esc(x.stats[k+'1']||'—')+' / '+esc(x.stats[k+'15']||'—')+'</b></div>').join('')+'<p>Тип урона · '+(x.damageType==='Magic'?'Магический':t(x.damageType))+'<br>Скорость движения · '+esc(x.stats.movement_spd)+'　 Регенерация ОЗ на 1 ур. · '+esc(x.stats.hp_regen1)+'</p>'+x.skills.map((s,j)=>'<article>'+(s.art?pic({slug:s.art}):'')+'<b>'+(j?'Навык '+j:'Пассивный навык')+' · '+esc(s.name)+'</b><p>'+(/\+\-|equal to 5 of the target/i.test(s.en)?'<strong>В источнике повреждены коэффициенты. Сверьте навык в игре.</strong><br>':'')+illustrated(s.description)+'</p><details><summary>Сверить перевод с оригиналом</summary>'+illustrated(s.en)+'</details></article>').join('')+links(x))
}
function catalogue(target,items=false,slot=null){
 const a=items?DB.items.filter(x=>!x.old):DB.heroes
 const tags=x=>items?[x.category]:x.roles
 target.innerHTML='<h2>'+(slot!==null?slot===6?'Выберите союзника':slot?'Выберите противника':'Выберите героя':items?'Предметы':'Герои')+'</h2><div class="row"><input aria-label="Поиск" placeholder="Поиск по названию"><select aria-label="Категория"><option value="">Все категории</option>'+opts([...new Set(a.flatMap(tags))])+'</select></div><div class="grid"></div>'
 if(!items&&slot===null)target.insertAdjacentHTML('afterbegin',levelControls())
 const [q,f]=target.querySelectorAll('input,select')
 if(!items)target.querySelector('.grid').insertAdjacentHTML('beforebegin',stagePicker())
 const phase=target.querySelector('.stageFilter select');if(phase)phase.onchange=draw
 function draw(){
 target.querySelector('.grid').innerHTML=a.filter(x=>(items||phaseFits(x,phase.value))&&(items||slot!==null||!poolOnly||personal(x))&&(!f.value||tags(x).includes(f.value))&&searchNames(x).toLowerCase().replaceAll('ё','е').includes(q.value.toLowerCase().trim().replaceAll('ё','е'))).sort((a,b)=>a.ru.localeCompare(b.ru,'ru')).map(x=>btn(slot!==null?'data-select="'+slot+'" data-id="'+x.slug+'" '+((team.includes(x.slug)||slots.slice(1).includes(x.slug)&&slots[slot]!==x.slug||slot===6&&(slots[0]===x.slug||ownMode==='manual'&&ownChoices.includes(x.slug)||!autoDuo&&allies.includes(x.slug)))?'disabled':''):'data-h="'+x.slug+'"',pic(x)+'<b>'+esc(x.ru)+'</b>'+stageBadge(x)+'<small>'+(items?x.price||'Особый':roles(x)+(myPool[x.slug]?' · '+familiarity[myPool[x.slug]]:''))+'</small>','card')).join('')||'Нет совпадений'
 }
 q.oninput=f.onchange=draw;draw();if(slot!==null)q.focus()
}
const lanes=['Gold','Exp','Mid','Jungle','Roam']
const chosen=new Set()
let duoLane='',allies=[],tier='all',autoDuo=false

let reservedDuo=[]
function activeChoices(){return ownChoices.filter(k=>!slots.slice(1).includes(k))}
let ownMode='all',ownChoices=[],ownQuery=''
function selectedLines(){return lanes.filter(l=>l!==duoLane&&(!chosen.size||chosen.has(l)))}
function ownCandidates(){
 const lines=selectedLines()
 return DB.heroes.filter(h=>h.lanes.some(l=>lines.includes(l))&&(!poolOnly||personal(h))&&!team.includes(h.slug)&&!slots.slice(1).includes(h.slug)&&!allies.includes(h.slug)).sort((a,b)=>a.ru.localeCompare(b.ru,'ru'))
}
function selfPanel(){
 const pool=ownCandidates()
 ownChoices=ownChoices.filter(k=>slots.slice(1).includes(k)||pool.some(h=>h.slug===k))
 const controls=[['all','Все доступные'],['meta','Топ-3 по мете'],['manual','Выбрать своих героев']].map(([k,v])=>btn('data-ownmode="'+k+'" aria-pressed="'+(k===ownMode)+'"',v,k===ownMode?'on':'')).join('')
 let content=''
 if(ownMode==='manual'){
 content='<div class="headline"><b>Мои варианты · '+activeChoices().length+'</b>'+btn('id="clearOwn"','Снять выбор')+'</div><small>Отметьте героев для этого драфта. Личный список сохранится без изменений.</small>'
 if(!pool.length)content+='<p>На выбранных позициях нет доступных героев. Проверьте линии и фильтр «Только мои герои».</p>'
 else content+='<input id="ownQuery" aria-label="Поиск своих героев" placeholder="Найти своего героя" value="'+esc(ownQuery)+'"><div class="pool" id="ownPool">'+pool.map(h=>btn('data-own="'+h.slug+'" aria-pressed="'+ownChoices.includes(h.slug)+'"',pic(h)+'<b>'+esc(h.ru)+'</b>'+stageBadge(h),ownChoices.includes(h.slug)?'on':'')).join('')+'</div>'
 }else if(ownMode==='meta'){
 content='<small>Три лучших доступных героя каждой вашей линии · '+(tierNames[tier]||'Все ранги')+' · 7 дней</small>'+selectedLines().map(l=>'<div class="filters"><b>'+t(l)+'</b>'+ownTop(l).map(heroBtn).join('')+'</div>').join('')
 }
 return '<article class="duo self"><div class="filters">'+controls+'</div>'+content+'</article>'
}
function ownTop(line){const pool=ownCandidates();return metaOrder(line,tier).filter(h=>pool.includes(h)).slice(0,3)}
function filterOwn(){
 const q=ownQuery.toLowerCase().trim().replaceAll('ё','е')
 for(const b of document.querySelectorAll('[data-own]')){
 const h=H[b.dataset.own]
 b.hidden=!(searchNames(h)).toLowerCase().replaceAll('ё','е').includes(q)
 }
}
function redrawChoices(){
 const y=$('#ownPool')?.scrollTop||0,expanded=$('#moreAllies')?.open
 draft()
 if($('#ownPool'))$('#ownPool').scrollTop=y
 if(expanded&&$('#moreAllies'))$('#moreAllies').open=true
}

function available(){
 return metaOrder(duoLane,tier).filter(h=>(ownMode!=='manual'||!ownChoices.includes(h.slug))&&!slots.slice(1).includes(h.slug)&&!team.includes(h.slug))
}
function duoPanel(){
 const pool=available()
 if(autoDuo)allies=pool.slice(0,3).map(x=>x.slug);else allies=reservedDuo.filter(k=>pool.some(x=>x.slug===k))
 const tile=x=>btn((autoDuo?'data-h=\"'+x.slug+'\" ':'')+'data-ally="'+x.slug+'" aria-pressed="'+allies.includes(x.slug)+'"',pic(x)+'<b>'+esc(x.ru)+'</b>'+stageBadge(x)+'<small>'+x.meta[tier].winRate+'% побед</small>',allies.includes(x.slug)?'on':'')
 const visible=autoDuo?pool.slice(0,3):pool.filter((x,i)=>i<6||allies.includes(x.slug))
 const more=autoDuo?[]:pool.filter(x=>!visible.includes(x))
 return '<article class="duo"><h3>Синергия · линия напарника</h3><div class="filters">'+['Off','Roam','Gold','Exp','Mid','Jungle'].map(l=>btn('data-duo="'+l+'" aria-pressed="'+(l===(duoLane||'Off'))+'"',l==='Off'?'Без дуо':t(l),l===(duoLane||'Off')?'on':'')).join('')+'</div>'+(duoLane?'<div class="poolbar"><label>Ранг <select id="tier">'+Object.entries({all:'Все ранги',...tierNames}).map(([k,v])=>'<option value="'+k+'" '+(tier===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+btn('id="autoDuo"','Топ-3 по мете',autoDuo?'on':'')+btn('id="manualDuo"','Выбрать своих героев',!autoDuo?'on':'')+'</div><p>'+(autoDuo?'Три лучших доступных героя по рейтингу линии':allies.length?'Выбрано героев · '+allies.length:'Отметьте одного или нескольких героев напарника')+'</p><div class="pool">'+visible.map(tile).join('')+'</div>'+(more.length?'<details id="moreAllies"><summary>Ещё герои · '+more.length+'</summary><div class="pool">'+more.map(tile).join('')+'</div></details>':'')+'<small>Мета за 7 дней · '+tableFor(7,tier).source+' · '+day(tableFor(7,tier).date)+' · Статистика героя по всем позициям. Рейтинг внутри линии учитывает место по победам (50%), выбору (25%) и банам (25%). Версия патча для статистики не указана.</small>':'<small>Укажите позицию друга, чтобы сравнить несколько вариантов для дуо.</small>')+'</article>'
}
function comparePairs(ranked,line){
 if(!duoLane||!allies.length)return ''
 return '<div class="compare">'+allies.map(id=>{
 const p=H[id],rows=ranked.filter(x=>ownMode!=='all'||x.partners.includes(p)).sort((a,b)=>Number(b.partners.includes(p))-Number(a.partners.includes(p)))
 return '<div>'+heroBtn(p)+(rows.length?rows.map(({h})=>btn('data-pick="'+h.slug+'" data-line="'+line+'"',pic(h)+'<span>'+esc(h.ru)+stageBadge(h)+'<small>'+(!pairSource(h,p,tier)?'Нет данных о паре':pairSource(h,p,tier)==='guide'?'Справочник':'Статистика дуо')+(gamePairs(h,p)?'<br>'+gamePairs(h,p):'')+'</small></span>','mini')).join(''):'<small>Нет известных пар</small>')+'</div>'
 }).join('')+'</div><h3>Общий подбор · '+t(line)+'</h3>'
}
function kit(g){
 const badge=(group,name,label)=>'<div>'+pic({slug:kitKey(group,name)})+'<small>'+label+'</small><b>'+t(name)+'</b></div>'
 return '<div class="kit">'+badge('emblems',g.emblem,'Эмблема')+'<div class="talents">'+g.talents.map(k=>'<div>'+pic({slug:kitKey('talents',k)})+esc(talents[k]||k)+'<small>'+esc(k)+'</small></div>').join('')+'</div>'+badge('spells',g.spell,'Заклинание')+'</div>'
}

function pickSection(line,e){
 const ids=ownMode==='meta'?ownTop(line).map(h=>h.slug):ownMode==='manual'?activeChoices():null
 const ranked=rankPicks(e,line,allies.length?duoLane:'',allies,tier,team,ids).filter(x=>!poolOnly||personal(x.h))
 const names=a=>a.map(x=>inlineEntity(x)).join(', ')
 const row=({h,good,bad,unclear,partners,teamPairs,score})=>'<div class="pick">'+heroBtn(h)+'<div>'+(teamPairs.length?'<div class="partners">В команде · '+names(teamPairs)+'</div>':'')+(myPool[h.slug]?'<small>'+esc(familiarity[myPool[h.slug]])+'</small>':'')+(duoLane&&h.meta[tier]?'<small>Победы героя · '+h.meta[tier].winRate+'%</small>':'')+(partners.length?'<div class="partners">Синергия '+(allies.length?partners.length+' из '+allies.length:'')+' · '+partners.map(p=>inlineEntity(p)+(pairSource(h,p,tier)==='guide'?' (справочник)':'')).join(', ')+'</div>':allies.length?'<small>Нет данных о синергии</small>':'')+(good.length?'<div class="good">Силен против · '+good.map(z=>inlineEntity(z)+' ('+evidence(h,z)+')').join(', ')+'</div>':'')+(bad.length?'<div class="bad">Уязвим против · '+names(bad)+'</div>':'')+(unclear.length?'<small>Спорные пары · '+names(unclear)+'</small>':'')+(e.length?'<small>Выгодных пар · '+good.length+' из '+e.length+'</small>':'')+'</div>'+btn('data-pick="'+h.slug+'" data-line="'+line+'"','Сборка →')+'</div>'
 return '<article><h2>'+t(line)+'</h2>'+comparePairs(ranked,line)+(ranked.length?(e.length&&ranked[0].score<0?'<p>У всех найденных героев рисков не меньше, чем выгодных пар.</p>':'')+(ids?ranked:ranked.slice(0,3)).map(row).join('')+(!ids&&ranked.length>3?'<details><summary>Ещё '+(ranked.length-3)+'</summary>'+ranked.slice(3).map(row).join('')+'</details>':''):(poolOnly?noPoolPicks(line):'<p>Для этой линии подходящих пар в базе нет.</p>'))+'</article>'
}
let shop={hero:'',key:'',cash:'',parts:{},space:6}
function shopping(h,b){
 if(shop.hero!==h.slug)shop={hero:h.slug,key:'',cash:'',parts:{},space:h.slug==='floryn'?5:6}
 const keys=b.list.filter(k=>I[k].price)
 if(!keys.includes(shop.key))shop.key=keys[0]
 const host=$('#shop')
 host.innerHTML='<h3>Что купить сейчас?</h3><div class="buyControls"><label>Собираю<select id="goal">'+keys.map(k=>'<option value="'+k+'" '+(k===shop.key?'selected':'')+'>'+esc(I[k].ru)+'</option>').join('')+'</select></label><label>Золото в наличии<input id="gold" type="number" inputmode="numeric" min="0" step="1" placeholder="Введите сумму" value="'+esc(shop.cash)+'"></label><label>Свободные слоты<select id="space">'+Array.from({length:h.slug==='floryn'?6:7},(_,i)=>'<option '+(i===shop.space?'selected':'')+'>'+i+'</option>').join('')+'</select></label></div><div id="advice" aria-live="polite"></div><div id="recipe"></div>'
 const draw=()=>{
 const key=shop.key,owned=shop.parts[key]??=new Set()
 const gold=Number(shop.cash),valid=shop.cash!==''&&Number.isSafeInteger(gold)&&gold>=0
 let plan
 try{plan=shoppingPlan(key,owned,valid?gold:0,shop.space)}catch{$('#advice').textContent='Не удалось проверить рецепт.';$('#recipe').innerHTML='';return}
 const {root,nodes,cheapest}=plan
 const {choice:best,note}=componentAdvice(plan,h,H[focusEnemy],matchState,gold)
 const label=n=>inlineEntity(n.x)
 let tip=''
 if(!valid)tip=shop.cash===''?'Укажите золото, чтобы увидеть доступную покупку.':'Введите целое число от нуля.'
 else if(!cheapest)tip='Все слоты заняты. Для покупки нужен свободный слот или подходящий компонент.'
 else if(best===root)tip='<b>Можно завершить предмет</b> · '+label(root)+' за '+root.cost+' зол. Останется '+(gold-root.cost)+' зол.'
 else if(best)tip='<b>Купите сейчас</b> · '+label(best)+' за '+best.cost+' зол. Останется '+(gold-best.cost)+' зол.<br><small>'+esc(best.x.bonus)+' · '+(note?note+' ':'')+esc(best.x.ru)+' входит в рецепт цели.</small>'
 else tip='Накопите ещё <b>'+(cheapest.cost-gold)+' зол.</b> на '+label(cheapest)+' за '+cheapest.cost+' зол.'
 $('#advice').innerHTML=tip+'<p>'+label(root)+' · к оплате '+root.cost+' зол.'+(root.credit?' · уже вложено '+root.credit:'')+(valid&&root.cost>gold?' · не хватает '+(root.cost-gold):'')+'</p>'
 $('#recipe').innerHTML=nodes.length===1?'<small>Покупается целиком.</small>':'<b>Компоненты</b><small>Отметьте то, что уже есть в инвентаре. Введите текущий остаток золота и число свободных слотов.</small>'+nodes.slice(1).map(n=>'<label class="part '+(n===best&&valid?'suggest':'')+'" style="--level:'+(n.id.split('.').length-2)+'"><input type="checkbox" data-part="'+n.id+'" '+(n.bought?'checked':'')+'>'+label(n)+'<span>'+(n.bought?'Есть':!n.fits?'Нет места':n.cost+' зол.')+'</span></label>').join('')+'<small>Вложенные строки — детали компонента выше. Цены показаны с учётом уже купленных частей. Приоритет зависит от ситуации, типа угрозы и цены доступных компонентов. После покупки обновите остаток вручную.</small>'
 }
 $('#goal').onchange=e=>{shop.key=e.target.value;draw()}
 $('#gold').oninput=e=>{shop.cash=e.target.validity.badInput?'-1':e.target.value;draw()}
 $('#space').onchange=e=>{shop.space=Number(e.target.value);draw()}
 $('#recipe').onchange=e=>{
 const id=e.target.dataset.part,set=shop.parts[shop.key]
 if(!id)return
 for(const k of set)if(k.startsWith(id+'.'))set.delete(k)
 if(e.target.checked)set.add(id);else set.delete(id)
 draw()
 }
 draw()
}
function draft(){
 const h=H[slots[0]],e=slots.slice(1).map(k=>H[k]).filter(Boolean)
 main.innerHTML='<div class="headline"><div><small>ПОДБОР ПО ЛИНИЯМ</small><h1>Контрпики против команды</h1></div>'+btn('id="reset"','Сбросить')+'</div><article><small>ПРОТИВНИКИ　'+e.length+' / 5</small><div class="slots">'+slots.slice(1).map((k,j)=>'<div>'+btn('data-slot="'+(j+1)+'"',k?pic(H[k])+esc(H[k].ru)+stageBadge(H[k]):'<b class="plus">+</b> Враг '+(j+1))+(k?btn('aria-label="Убрать" data-remove="'+(j+1)+'"','×','remove'):'')+'</div>').join('')+'</div></article>'
 if(!e.some(x=>x.slug===focusEnemy))focusEnemy=''
 if(!h){
 main.innerHTML+=levelControls()+lineup()+scouting(e)
 main.innerHTML+='<h2>Где вы играете?</h2><div class="filters">'+['All',...lanes].map(l=>btn('data-filter="'+l+'" aria-pressed="'+(l==='All'?!chosen.size:chosen.has(l))+'"',l==='All'?'Все линии':t(l),(l==='All'?!chosen.size:chosen.has(l))?'on':'')).join('')+'</div>'
 const duoHTML=duoPanel()
 const taken=e.filter(x=>ownMode==='manual'&&ownChoices.includes(x.slug)||!autoDuo&&reservedDuo.includes(x.slug)||poolOnly&&personal(x))
 if(taken.length)main.innerHTML+='<p class="taken">Соперник забрал · '+taken.map(x=>inlineEntity(x)).join(', ')+'. После снятия пика выбор восстановится.</p>'
 main.innerHTML+=selfPanel()+duoHTML
 if($('#ownQuery')){$('#ownQuery').oninput=e=>{ownQuery=e.target.value;filterOwn()};filterOwn()}
 if(chosen.size===1&&chosen.has(duoLane)){main.innerHTML+='<p>У вас с напарником одна линия. Выберите другую позицию для себя или напарника.</p>';return}
 if(ownMode==='manual'&&!activeChoices().length){main.innerHTML+='<p>Выберите хотя бы одного своего героя для расчёта.</p>';return}
 if(duoLane&&!allies.length&&!reservedDuo.length){main.innerHTML+='<p>Отметьте героя напарника или выберите «Без дуо».</p>';return}
 if(ownMode==='all'&&!e.length&&!team.length&&!duoLane){main.innerHTML+='<p>Выберите до пяти противников и одну или несколько линий. Рекомендации появятся после первого выбора.</p>';return}
 main.innerHTML+='<p>'+(e.length===0?(duoLane?'Подбор дуо · ':'Ваши варианты · '):e.length<5?'Предварительный подбор · ':'')+'Выберите портрет для просмотра навыков или откройте сборку под этот состав.</p><details><summary>Как сравниваются герои</summary>За каждую выгодную пару начисляется один балл, за невыгодную снимается один. Дуо даёт один балл. Наличие синергии с уже выбранными союзниками даёт ещё один балл. При равенстве выше герой с большим числом подходящих напарников, затем с меньшим числом рисков, затем с большим числом пар из статистики и более высоким местом в мете. Ранг применяется к мете и статистике дуо. Контрпики учитываются по всем рангам. При отсутствии статистики пары используем отмеченные связи из справочника. Противоречивые и неизвестные пары не учитываются. Источники — MLBBDex и Moonton за 7 дней по всем рангам. Это не прогноз победы.</details>'+selectedLines().filter(l=>ownMode!=='manual'||activeChoices().some(k=>H[k].lanes.includes(l))).map(l=>pickSection(l,e)).join('')
 return
 }
 main.innerHTML+=btn('id="back"','← К списку контрпиков')+'<h2>'+inlineEntity(h)+'</h2>'+stageBadge(h)
 lane=lane in h.guides?lane:Object.keys(h.guides)[0]
 if(!lane){main.innerHTML+='<p>Нет проверенной основы сборки для героя.</p>';return}
 const plan=planMatch(h,lane,e,matchState,focusEnemy)
 const {builds,g,info}=plan,b=builds[mode]
 main.innerHTML+=situation(e,plan)
 main.innerHTML+='<div class="headline"><h2>Рекомендации</h2><select aria-label="Линия" id="lane">'+opts(Object.keys(h.guides),lane)+'</select></div><div class="modes">'+builds.map((x,j)=>btn('data-mode="'+j+'"',x.title,j===mode?'on':'')).join('')+'</div><article><p>'+info+'</p><div class="gear">'+b.list.map((k,j)=>btn('data-h="'+k+'"',pic(I[k])+'<b>'+esc(I[k].ru)+'</b><small>'+esc(b.why[k])+'</small>','card')).join('')+'</div>'+kit(g)+'<div class="extras"><div>Стоимость <b>'+b.list.reduce((a,k)=>a+(I[k].price||0),0)+' зол.</b></div></div><div id="shop"></div>'+heroBtn(h)+'<p>'+esc(rules[h.slug]||'Основа взята из профильного гайда. Особые взаимодействия пассивки отдельно не проверены.')+'</p><details><summary>Как рассчитана сборка</summary><p>Гайд MLBBDex и популярные сочетания предметов для линии. Приоритеты меняются по классу, типу урона и списку героев с лечением или щитами. Это ориентир без симуляции урона. Максимальный урон означает приоритет атаки. Проверьте эффекты по карточкам и в клиенте игры.</p></details></article><div class="pairs">'+links(h)+'</div>'
 main.insertAdjacentHTML("beforeend",purchaseRoute(h,b,plan)+proPanel(h,lane,true))
 shopping(h,b)
 $('#lane').onchange=ev=>{lane=ev.target.value;draft()}
}
let metaLane='All'
const talentNames=['Азарт','Мастер-убийца','Убийственный пир','Живучесть','Соберись','Ударная волна','Разрыв','Стойкость','Ловкость','Фестиваль крови','Смелый удар','Опытный охотник','Нечестивая ярость','Боевой клич','Проворство','Мастер оружия','Власть времени','Вдохновение','Метка фокуса','Смертельный удар','Квантовый заряд','Смертельное возгорание','Крепость','Охотник за скидками','Благословение леса','Поиск слабости']
const talents=Object.fromEntries('Thrill|Master Assassin|Killing Spree|Vitality|Pull Yourself Together|Concussive Blast|Rupture|Tenacity|Agility|Festival of Blood|Brave Smite|Seasoned Hunter|Impure Rage|War Cry|Swift|Weapons Master|Temporal Reign|Inspire|Focusing Mark|Fatal|Quantum Charge|Lethal Ignition|Firmness|Bargain Hunter|Wilderness Blessing|Weakness Finder'.split('|').map((k,i)=>[k,talentNames[i]]))
const tierNames={epic:'Эпик',legend:'Легенда',mythic:'Мифический',honor:'Мифическая честь',glory:'Мифическая слава'}
function filters(lines,selected,field){
 return '<div class="filters">'+lines.map(l=>btn('data-'+field+'="'+l+'" aria-pressed="'+(l===selected)+'"',l==='All'?'Все линии':t(l),l===selected?'on':'')).join('')+'</div>'
}
function buildPreview(h,line,inside=false){
 const {items,top}=popularBuild(h,line)
 return '<article class="preview"><h3>Топ-сборка · '+t(line)+'</h3><div class="gear">'+items.map(k=>'<div class="card" title="'+esc(I[k].bonus)+'">'+pic(I[k])+esc(I[k].ru)+'</div>').join('')+'</div>'+kit(top)+(top.pickRate!=null?'<small>Самая популярная тройка в выборке · '+top.items.map(itemLabel).join(', ')+'<br>Выбор '+esc(top.pickRate)+'% · Победы '+esc(top.winRate)+'%. Показатели относятся к тройке с эмблемой и заклинанием. Полный комплект дополнен по гайду и правилам совместимости.</small>':'<small>По гайду для линии</small>')+'</article>'+(inside?'':proPanel(h,line))
}
function profile(h,line){
 const metaView=page===3
 const header=metaView?'Сборка по линии':'Кого взять против героя «'+inlineEntity(h)+'»?'
 const choices=filters(metaView?h.lanes:lanes,line,'position')
 if(metaView)return crossCheck(h)+'<h3>'+header+'</h3>'+choices+buildPreview(h,line)
 const list=opponents(h,line)
 return '<h3>'+header+'</h3>'+choices+'<p>Ваша линия · '+t(line)+'. Указаны ранги, где отмечено преимущество в паре. Статистика не ограничена дуэлями на линии.</p>'+(list.length?list.map(({x,ranks,all})=>'<div class="versus">'+pic(x)+'<div><b>'+esc(x.ru)+'</b>'+stageBadge(x)+'<small>'+(all?(evidence(x,h)):ranks.map(r=>tierNames[r]||esc(r)).join(', '))+'</small></div>'+btn('data-preview="'+x.slug+'"','Сборка')+'</div>').join(''):'<p>В базе нет подходящих пар. Попробуйте другую линию.</p>')+'<div id="opponentBuild"></div>'
}
let period='7',metaTier='all',sortKey='0'
function ageNote(date){
 if(date.slice(0,10)<DB.patches[0].date)return '⚠ Данные получены до последнего патча.'
 return Date.now()-Date.parse(date)>3*86400000?'⚠ Данные старше трёх дней. Обновите базу.':''
}
const pct=n=>Number(n.toFixed(2)).toLocaleString('ru')+'%'
function meta(){
 main.innerHTML='<div class="headline"><h1>Мета</h1>'+btn('id="allSync"','Обновить всё','on')+'</div><div id="updateText" role="status"></div>'+filters(['All',...lanes],metaLane,'meta')+'<div class="filters controls"><label>Ранг<select id="metaTier">'+Object.entries({all:'Все ранги',...tierNames}).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><label>Период<select id="period">'+Object.keys(windowsML).map(n=>'<option value="'+n+'">'+n+(n==='1'?' день':n==='3'?' дня':' дней')+'</option>').join('')+'</select></label><label>Порядок<select id="sort"><option value="0">По победам</option><option value="1">По выбору</option><option value="2">По банам</option></select></label></div><p id="statNote"></p><article id="rates"></article>'
 $('#rates').insertAdjacentHTML('beforebegin','<label class="proonly"><input type="checkbox" id="proonly"> Только с турнирными сборками · '+new Set(PRO.rows.map(r=>r.hero)).size+' героев</label>')
 $('#proonly').onchange=draw
 $('#allSync').onclick=refresh;showStatus()
 $('#period').value=period;$('#metaTier').value=metaTier;$('#sort').value=sortKey
 function draw(){
 period=$('#period').value;metaTier=$('#metaTier').value;sortKey=$('#sort').value
 const {rows,date,source,prev}=tableFor(period,metaTier)
 const prior=prev?.tables[metaTier]
 const comparison=period==='1'?'7':'1'
 const second=tableFor(comparison,metaTier)
 const delta=h=>{
 const key=h.slug,ref=prior?.[key]??second.rows[key]?.[0]
 if(ref==null)return ''
 const n=+((rows[key][0]-ref)*(prior||period==='1'?1:-1)).toFixed(2)
 return '<small class="'+(n>0?'good':n<0?'bad':'')+'">'+(n>0?'↑ +':n<0?'↓ ':'= ')+n+'</small>'
 }
 $('#statNote').textContent=source+' · '+day(date)+' · Все позиции героя. Стрелки показывают разницу побед в п. п. '+(prior?'с предыдущим срезом от '+day(prev.date):period==='1'?'за сутки относительно 7 дней.':'за последние сутки относительно выбранного периода.')+' '+ageNote(date)
 $('#rates').innerHTML='<div class="rate"><b>Герой</b><span>Победы</span><span>Выбор</span><span>Баны</span></div>'+DB.heroes.filter(h=>(!$("#proonly").checked||PRO.rows.some(r=>r.hero===h.slug))&&rows[h.slug]&&(metaLane==='All'||h.lanes.includes(metaLane))).sort((a,b)=>rows[b.slug][sortKey]-rows[a.slug][sortKey]).map(h=>'<div class="rate" data-h="'+h.slug+'">'+heroBtn(h)+rows[h.slug].map((n,i)=>'<span>'+pct(n)+(i?'':delta(h))+'</span>').join('')+'</div>').join('')
 }
 $('#sort').onchange=$('#period').onchange=$('#metaTier').onchange=draw
 main.querySelectorAll('[data-meta]').forEach(b=>b.onclick=()=>{
 metaLane=b.dataset.meta
 main.querySelectorAll('[data-meta]').forEach(a=>{a.classList.toggle('on',a===b);a.setAttribute('aria-pressed',String(a===b))})
 draw()
 })
 $('#rates').onclick=e=>{if(!e.target.closest('button')){const r=e.target.closest('[data-h]');if(r)detail(H[r.dataset.h])}}
 draw()
}
function crossCheck(h){
 const {rows,date,source}=tableFor(period,metaTier),other=FEEDS.core?.tables[period]?.[metaTier]?.[h.slug]
 if(!rows[h.slug])return ''
 return '<p>'+source+' · '+day(date)+' · '+pct(rows[h.slug][0])+' побед'+(other&&source==='Moonton'?'<br>MLBB Core · '+day(FEEDS.core.date)+' · '+pct(other[0])+' побед':'')+'</p><small>Один первоисточник, даты срезов могут отличаться. Сборка из MLBBDex рассчитана по всем рангам.</small>'
}
let results={}
function sourceList(){
 const state=(key)=>results[key]===false?' · сохранена копия':results[key]?' · проверено':''
 const row=(name,url,desc)=>'<p><a target="_blank" rel="noopener" href="'+url+'">'+name+'</a><br>'+esc(desc)+'</p>'
 const counters=FEEDS.counters,wiki=FEEDS.wiki
 return '<details id="sources"><summary>Источники и состояние обновлений</summary>'+row('Moonton','https://www.mobilelegends.com/rank',Object.keys(windowsML).map(k=>k+' дн. — '+(FEEDS.moon[k]?day(FEEDS.moon[k].date):'нет данных')+state(k)).join(' / '))+row('MLBB Core','https://mlbbcore.com/rankings/','Резерв рейтинга Moonton · '+day(FEEDS.core.date)+state('core'))+row('MLBBDex','https://github.com/achedon12/mlbb','Каталог · '+day(DB.sync)+' · сборки, контрпики и пары · '+day(DB.date)+state('dex'))+row('Moonton · противостояния','https://www.mobilelegends.com/rank','Все ранги · 7 дней · '+Object.keys(counters.pairs).length+' пар · '+day(counters.date)+state('counters')+(counters.date.slice(0,10)<DB.patches[0].date?' · отключены до свежего среза':''))+row('MLBB Wiki','https://mobilelegends.fandom.com/wiki/Patch_Notes','Проверка наличия страниц патчей · '+wiki.versions.length+' · '+day(wiki.date)+state('wiki'))+row('Liquipedia','https://liquipedia.net/mobilelegends/Portal:Patches','Патчи через MLBBDex. Даты и ссылки указаны в истории.')+'<small>MLBB Core использует данные Moonton. Согласие сайтов не означает независимое подтверждение. Отдельная проверка клиента игры не выполняется.</small></details>'
}
function saveFeeds(){
 try{localStorage.setItem(feedsKey,JSON.stringify(FEEDS));return true}catch{return false}
}
const marks={buff:['↑','Усилен'],nerf:['↓','Ослаблен'],adjust:['↔','Изменён']}
function mark(type){
 const k=Object.hasOwn(marks,type)?type:'adjust'
 return '<span class="mark '+k+'">'+marks[k].join(' ')+'</span>'
}
function balanceRows(p){
 const groups=new Map()
 for(const a of p.adjustments){
 const id=a.slug||a.name
 if(!groups.has(id))groups.set(id,[])
 groups.get(id).push(a)
 }
 return [...groups.values()].map(group=>{
 const a=group[0],slug=(a.slug||'').replace(/^classic-/,''),h=H[slug]
 const type=group.every(x=>x.type===a.type)?a.type:'adjust'
 const name=h?esc(h.ru)+(slug!==a.slug?' · Классика':''):esc(a.name)
 const content=group.map(x=>(x.intro?'<p>'+illustrated(x.intro)+'</p>':'')+(x.sections||[]).map(s=>'<h4>'+illustrated(s.name||s.category||'Правка')+'</h4>'+(s.changes||[]).map(c=>'<p>'+(c.text?illustrated(c.text):illustrated(c.label)+' · '+illustrated(c.before??'—')+' → '+illustrated(c.after??'—'))+'</p>').join('')).join('')).join('')
 return '<details class="change"><summary>'+(h?pic(h):'')+'<b>'+name+(h?stageBadge(h):'')+'</b>'+mark(type)+'</summary>'+(content||'<p>Подробности смотрите в тексте обновления.</p>')+(h?btn('data-h="'+slug+'"','Карточка героя'):'')+'</details>'
 }).join('')
}
let checking=false,updateText=''
const categories={items:'Предметы и благословения',heroes:'Баланс героев',newHero:'Новые и переработанные герои',talents:'Эмблемы и таланты',spells:'Боевые заклинания',field:'Поле боя и экономика',system:'Система и управление',mode:'Режимы игры',events:'События',fix:'Исправления ошибок',other:'Другие изменения'}
let patchFilter='all'
function itemHistory(x){
 const list=DB.patches.flatMap(p=>(p.parts?.items||[]).filter(a=>a.slug===x.slug).map(a=>'<details><summary>Патч '+esc(p.version)+'　'+mark(a.type)+'</summary>'+notes(a.body)+'</details>'))
 return (x.corrected?'<p>Пассивный эффект уточнён по патчу '+esc(x.corrected)+'</p>':'')+(list.length?'<h3>История предмета</h3>'+list.join(''):'')
}
function notes(body){
 return body.split('\n').map(l=>'<p class="'+(l.includes('→')?'numbers':'')+'">'+illustrated(l)+'</p>').join('')
}
function patchSection(p,k){
 const rows=p.parts?.[k]||[]
 if(k==='heroes')return p.adjustments.length?'<details class="subpatch" open><summary>'+categories.heroes+' · '+new Set(p.adjustments.map(a=>a.slug)).size+'</summary>'+balanceRows(p)+'</details>':''
 if(!rows.length)return ''
 const content=rows.map(a=>{
 const x=I[a.slug]
 if(k==='items')return '<div class="equipment"><div class="row">'+(x?btn('data-h="'+x.slug+'"',pic(x)+'<b>'+esc(x.ru)+'</b>','mini'):'<b>'+esc(a.title)+'</b>')+mark(a.type)+'</div>'+notes(a.body)+'</div>'
 const hero=k==='newHero'&&DB.heroes.find(h=>h.name===a.title)
 return '<div class="patchnote">'+(hero?heroBtn(hero):'<h4 class="row">'+illustrated(a.title)+'</h4>')+notes(a.body.replace(/^Sprint /,'Спринт ').replace(/^Concussive Blast /,'Ударная волна '))+'</div>'
 }).join('')
 return '<details class="subpatch" '+(k==='items'||patchFilter===k?'open':'')+'><summary>'+categories[k]+(k==='items'?' · '+rows.length:'')+'</summary>'+content+'</details>'
}
function patchList(){
 const selected=patchFilter==='all'?Object.keys(categories):[patchFilter]
 let first=true
 return DB.patches.map(x=>{
 const parts=selected.map(k=>patchSection(x,k)).join('')
 if(!parts&&patchFilter!=='all')return ''
 const expanded=first||patchFilter!=='all';first=false
 return '<article><details '+(expanded?'open':'')+'><summary>'+(/[a-z]$/.test(x.version)?'Мини-патч ':'Патч ')+esc(x.version)+'　·　'+day(x.date)+'</summary>'+parts+'<details><summary>Текст разделов патча</summary><p class="pre">'+esc(x.body)+'</p></details><a href="'+esc(x.link)+'">Источник</a></details></article>'
 }).join('')||'<p>В загруженных патчах нет изменений этого типа.</p>'
}

function historyView(){
 main.innerHTML='<div class="headline"><h1>История баланса</h1>'+btn('id="patchUpdate"','Обновить всё','on')+'</div><p>Основной сервер · патч '+esc(DB.patches[0].version)+' · статистика от '+day(DB.date)+' · '+ageNote(DB.date)+'</p><div id="updateText" role="status"></div>'+(DB.pending?.length?'<p>Пока нет полных данных для сборок · '+esc(DB.pending.join(', '))+'</p>':'')+updateSummary()+personalPatch()+'<label class="patchfilter">Раздел патча <select id="patchFilter">'+Object.entries({all:'Все изменения',...categories}).map(([k,v])=>'<option value="'+k+'" '+(patchFilter===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label><small>Стрелки показывают оценку из патча. Нажмите на портрет или предмет, чтобы узнать подробности.</small><div id="patchList">'+patchList()+'</div>'+sourceList()
 $('#patchFilter').onchange=e=>{patchFilter=e.target.value;$('#patchList').innerHTML=patchList()}
 bindPatch();$('#patchUpdate').onclick=refresh
 showStatus()
}
function showStatus(){
 for(const id of ['#refresh','#patchUpdate','#allSync'])if($(id))$(id).disabled=checking
 for(const id of ['#notice','#updateText'])if($(id))$(id).textContent=updateText
}
async function refresh(){
 if(checking)return
 checking=true;results={}
 let fallback=''
 if(channelRoot){
 updateText='Проверяю общий источник…';showStatus()
 try{updateText=await fromChannel();checking=false;render();showStatus();return}
 catch{fallback='Общий источник не прошёл проверку. Использованы прямые запросы. '}
 }
 const checkingPros=updatePros()
 const before=DB.patches[0].version;let partial=false,done=0
 const tick=(k,ok)=>{results[k]=ok;updateText='Проверяю источники · '+(++done)+' / 9';showStatus()}
 updateText='Запрашиваю игровые данные…';showStatus()
 try{
 const labels=Object.fromEntries([...DB.heroes,...DB.items].map(x=>[x.slug,x.ru]))
 const [base,feeds]=await Promise.all([loadSnapshot(labels).then(n=>{n.patches=combineNotes(n.patches,DB.patches);guardSnapshot(n);tick('dex',true);return n}).catch(async()=>{tick('dex',false);try{const n=await notesOnly(DB);guardSnapshot(n);partial=true;return n}catch{return DB}}),syncFeeds(DB,FEEDS,tick)])
 let saved=true
 if(base!==DB)try{localStorage.setItem(dbKey,JSON.stringify(base))}catch{saved=false}
 globalThis.FEEDS=feeds.next
 saved=saveFeeds()&&saved
 globalThis.DB=base;rebuildTables()
 await checkingPros
 const count=Object.values(results).filter(Boolean).length
 const latest=DB.patches[0]
 if(before!==latest.version)patchFilter='all'
 updateText=(!results.dex&&!partial?'Проверить патчи не удалось. Сохранена версия '+before:((before===latest.version?'Сохранённая версия ':'Установлен патч '+before+' → ')+latest.version+' · '+day(latest.date)+' · изменений героев '+latest.adjustments.length+(partial?'. Загружены только патчи, основная база осталась прежней':'')))+'. '+(partial?'Дополнительные источники · '+count+' из 8.':'Источники · '+count+' из 9.')+(!saved?' Данные могут не сохраниться после закрытия.':'')
 updateText=fallback+updateText+" "+proMessage
 render()
 }catch{updateText='Не удалось завершить проверку. Повторите позже.'}
 finally{checking=false;showStatus()}
}
function render(){
 $('nav').innerHTML=tabs.map((x,j)=>btn('data-page="'+j+'"',x,j===page?'active':'')).join('')
 $('#status').textContent='● Основной · '+DB.patches[0].version
 ;[draft,()=>catalogue(main),()=>catalogue(main,true),meta,historyView,compareView][page]()
}
document.addEventListener('change',ev=>{if(ev.target.id==='tier'){tier=ev.target.value;draft()}})
document.addEventListener('change',ev=>{
 const id=ev.target.dataset.status
 if(!id)return
 if(ev.target.value==='none')delete myPool[id];else myPool[id]=ev.target.value
 try{localStorage.setItem('helper-pool',JSON.stringify(myPool));$('#saveNote').textContent='Отметка сохранена на устройстве.'}catch{$('#saveNote').textContent='Отметка действует до закрытия страницы.'}
 if(page===1)modal.addEventListener('close',render,{once:true})
 else if(page===0&&!slots[0])draft()
})
document.onclick=ev=>{
 const el=ev.target.closest('button');if(!el)return
 const d=el.dataset
 if(el.classList.contains('close'))return modal.close()
 if(d.position){
 const panel=$('#profile')
 panel.dataset.current=d.position
 panel.innerHTML=profile(H[panel.dataset.hero],d.position)
 return
 }
 if(d.preview){
 const dest=$('#opponentBuild')
 dest.innerHTML='<h2>'+inlineEntity(H[d.preview])+'</h2>'+buildPreview(H[d.preview],$('#profile').dataset.current)
 dest.scrollIntoView({block:'start'})
 return
 }
 if(d.editpool)return editRoster(lanes.includes(d.editpool)?d.editpool:'')
 if(d.mine){if(!DB.heroes.some(personal))return editRoster();poolOnly=!poolOnly;render();return}
 if(d.level){myLevel=d.level;try{localStorage.setItem('helper-level',myLevel)}catch{}render();return}
 if(d.focus||d.state){
 if(d.focus)focusEnemy=d.focus==='auto'?'':d.focus
 if(d.state)matchState=d.state
 mode=focusEnemy||matchState==='behind'?2:matchState==='ahead'?0:1
 shop.key='';draft()
 const rival=H[focusEnemy]
 const h=H[slots[0]]
 const plan=planMatch(h,lane,slots.slice(1).map(k=>H[k]).filter(Boolean),matchState,focusEnemy)
 const goal=plan.guard||plan.builds[mode].list.find(k=>I[k].price&&I[k].category!=='Movement')
 if(goal){shop.key=goal;shopping(h,plan.builds[mode])}
 return
 }
 if(d.h)return detail(H[d.h]||I[d.h])
 if(el.id==='teamAdd'){openBox('');return catalogue(box,false,6)}
 if(d.select==='6'){if(team.length<4)team.push(d.id);modal.close();draft();return}
 if(d.cut){team=team.filter(k=>k!==d.cut);draft();return}
 if(d.slot){openBox('');return catalogue(box,false,+d.slot)}
 if(d.ownmode){ownMode=d.ownmode;ownQuery='';redrawChoices();return}
 if(d.own||el.id==='clearOwn'){
 ownChoices=d.own?(ownChoices.includes(d.own)?ownChoices.filter(k=>k!==d.own):[...ownChoices,d.own]):[]
 redrawChoices();return
 }
 if(d.ally){
 const expanded=$('#moreAllies')?.open
 autoDuo=false
 reservedDuo=reservedDuo.includes(d.ally)?reservedDuo.filter(x=>x!==d.ally):[...reservedDuo,d.ally]
 draft()
 if(expanded&&$('#moreAllies'))$('#moreAllies').open=true
 return
 }
 if(el.id==='autoDuo'){autoDuo=true}
 else if(el.id==='manualDuo'){if(autoDuo)reservedDuo=[];autoDuo=false}
 else if(d.duo){if(duoLane===d.duo)return;reservedDuo=[];duoLane=d.duo==='Off'?'':d.duo;allies=[];autoDuo=!!duoLane}
 else if(d.filter){ownQuery=''
 if(d.filter==='All')chosen.clear()
 else if(chosen.has(d.filter))chosen.delete(d.filter)
 else chosen.add(d.filter)
 if(chosen.size===5)chosen.clear()
 }
 else if(d.pick){slots[0]=d.pick;lane=d.line;mode=focusEnemy||matchState==='behind'?2:matchState==='ahead'?0:1;scrollTo(0,0)}
 else if(el.id==='back'){slots[0]='';lane=''}
 else if(d.page){page=+d.page;if(!page)slots[0]='';scrollTo(0,0)}
 else if(d.mode)mode=+d.mode
 else if(d.select||d.use){const j=+(d.select||0);if(d.use)slots=slots.map(x=>x===d.use?'':x);slots[j]=d.use||d.id;if(j&&slots[j]===slots[0]){slots[0]='';lane=''}if(!j){mode=1;lane=page===3?$('#profile')?.dataset.current||'':'';scrollTo(0,0)}modal.close();page=0}
 else if(d.remove){slots[d.remove]=''}
 else if(el.id==='reset'){reservedDuo=[];ownChoices=[];ownMode='all';ownQuery='';team=[];focusEnemy='';matchState='even';poolOnly=false;mode=0;shop.hero='';slots=Array(6).fill('');chosen.clear();lane='';duoLane='';allies=[];autoDuo=false;tier='all'}
 else return
 render()
}
document.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.hidden=true},true)
render()
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>$('#notice').textContent=' Кеш недоступен')
$('#refresh').onclick=refresh







function checkOnOpen(){
 if(!navigator.onLine||document.hidden||checking)return
 if(Date.now()-(checkOnOpen.last||0)<3*3600000)return
 checkOnOpen.last=Date.now()
 refresh()
}
setTimeout(checkOnOpen,1500)
window.addEventListener('online',()=>{checkOnOpen.last=0;checkOnOpen()})
document.addEventListener('visibilitychange',checkOnOpen)
setInterval(checkOnOpen,3600000)




function rebuildTables(){
iconLookup=null
 fillRatings(DB)
 for(const [table,list] of [[H,DB.heroes],[I,DB.items]]){
 for(const k of Object.keys(table))delete table[k]
 for(const x of list)table[x.slug]=x
 }
 itemKeys.splice(0,itemKeys.length,...DB.items.slice().sort((a,b)=>b.name.length-a.name.length))
}
