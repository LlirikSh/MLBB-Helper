const H=Object.fromEntries(DB.heroes.map(x=>[x.slug,x])), I=Object.fromEntries(DB.items.map(x=>[x.slug,x]))
const rules={
 bruno:'Пассивка накапливает шанс крита. Исключён Золотой посох, приоритет у критического урона.',
 beatrix:'Критический шанс преобразуется в атаку. Исключены эффекты, требующие критического попадания.',
 lesley:'Усиленная атака зависит от крита. Сохраняем критические попадания.',
 kimmy:'Скорость атаки преобразуется в магическую силу. Не рассчитываем на ускорение стрельбы.',
 terizla:'Скорость атаки превращается в физическую атаку. Исключены сборки на частые попадания.',
 brody:'Приоритет у физической атаки и меток, без упора на частые удары.',
 floryn:'Один слот зарезервирован под фонарь из пассивного навыка.',
 ling:'Сохраняем критические попадания для пассивного навыка.',
 karrie:'Частые попадания помогают накапливать метки Светового колеса.'
}
const crit='berserker-s-fury haas-claws windtalker great-dragon-spear'.split(' ')
const anti=['glowing-wand','sea-halberd','dominance-ice']
const incompatible=[crit.concat('golden-staff'),anti,['malefic-gun','malefic-roar'],['winter-crown','wind-of-nature'],['endless-battle','starlium-scythe']]
function allowed(id,k,list){
 if(!I[k]||I[k].old||list.includes(k)||k.endsWith('potion'))return false
 if(['bruno','lesley','ling','beatrix'].includes(id)&&k==='golden-staff')return false
 if(['beatrix','kimmy'].includes(id)&&crit.includes(k))return false
 if(['kimmy','terizla','brody'].includes(id)&&['swift-boots','golden-staff','corrosion-scythe','demon-hunter-sword'].includes(k))return false
 return !incompatible.some((g,j)=>g.includes(k)&&list.some(z=>g.includes(z)&&(j||[z,k].includes('golden-staff'))))
}
const itemKeys=Object.values(I).sort((a,b)=>b.name.length-a.name.length)
function match(n){if(n.includes("Magic Boots"))return "magic-shoes";return itemKeys.find(x=>n.includes(x.name))?.slug}
function analyse(h,lane,enemies,rival=null){
 const g=h.guides[lane], id=h.slug
 const core=g.items.map(match).filter(Boolean)
 const pop=g.core.flatMap(x=>x.items.map(match)).filter(Boolean)
 const count=f=>enemies.filter(f).length
 const heal=count(hasSustain)
 const tanks=count(x=>x.roles.includes('Tank'))
 const magic=count(x=>x.damageType==='Magic'), phys=count(x=>/^Ph/.test(x.damageType))
 const auto=count(x=>x.roles.includes('Marksman')&&x.damageType!=='Magic')
 const def=lane==='Roam'||h.roles[0]==='Tank'
 const mage=id==='kimmy'||core.filter(k=>I[k].category==='Magic').length>=2||(h.damageType==='Magic'&&!core.some(k=>I[k].category==='Attack'))
 const boot=k=>I[k]?.category==='Movement'
 const shoes=core.find(boot)|| (def?'tough-boots':mage?'arcane-boots':'warrior-boots')
 const hp=def?'dominance-ice':mage?'glowing-wand':'sea-halberd'
 const pen=mage?'divine-glaive':'malefic-roar'
 const burst=count(x=>['eudora','kagura','kadita','gusion','aurora','vale','harley'].includes(x.slug)); const guard=rival?(rival.damageType==='Magic'?(rival.specialties.includes('Burst')?'valkyrie-s-shield':'radiant-armor'):rival.damageType==='Mixed'?'immortality':rival.roles.includes('Marksman')?(!def&&!mage?'wind-of-nature':'blade-armor'):'antique-cuirass'):magic>phys?(burst?'valkyrie-s-shield':'radiant-armor'):auto&&!def&&!mage?'wind-of-nature':auto?'blade-armor':'antique-cuirass'
 const attack=mage?['holy-crystal','divine-glaive','genius-wand','blood-wings']:['blade-of-despair','malefic-roar','hunter-strike','blade-of-the-heptaseas']
 const base=core.filter(k=>!boot(k)), damage=[...base,...pop].filter(k=>I[k].category!=='Defense')
 const seen=new Set(); const builds=['Максимальный урон','Сбалансированная','Ситуационная'].map((title,j)=>{
 const list=[],why={}
 function add(k,note){
 if(list.length===6||!allowed(id,k,list)||boot(k)&&list.some(boot))return
 list.push(k);why[k]=note
 }
 if(id==='floryn')add('lantern-of-hope','Пассивный навык')
 add(j===2&&magic>phys?'tough-boots':shoes,'Передвижение')
 if(j===0){
 if(tanks&&!def)add(pen,'Пробивание против танков')
 if(def)add(base[0],'Основа роли')
 damage.slice(0,3).forEach(k=>add(k,'Атакующая часть сборки'))
 add(def?'cursed-helmet':attack[0],'Дополнительный урон')
 }else{
 if(j===2&&rival)add(guard,'Защита от '+rival.ru)
 add(base[0],'Основа сборки')
 if(heal)add(hp,'Против лечения или щитов')
 if(j===2){
 add(guard,rival?'Защита от '+rival.ru:magic>phys?(burst?'Против магического взрывного урона':'Против серии магических атак'):auto?'Против физических автоатак':'Против физических навыков')
 if(tanks&&!def)add(pen,'Против защиты танков')
 else add(def?'guardian-helmet':'immortality','Запас прочности')
 }else add(def?guard:'immortality','Выживаемость')
 }
 const pool=j===0?[...damage,...(def?base:attack)]:[...base,...pop]
 for(const k of [...pool,...(def?['oracle','immortality','guardian-helmet','radiant-armor','blade-armor']:attack),'immortality','brute-force-breastplate','guardian-helmet'])add(k,I[k]?.summary||'Дополнение')
 const key=()=>[...list].sort().join()
 if(seen.has(key())){
 const old=list.pop()
 for(const k of [magic>phys?'oracle':'brute-force-breastplate','guardian-helmet','immortality','radiant-armor','twilight-armor','blade-armor','antique-cuirass']){
 if(k===old||!allowed(id,k,list))continue
 add(k,I[k].summary)
 if(!seen.has(key()))break
 list.pop()
 }
 }
 seen.add(key())
 return {title,list,why}
 })
 return {builds,g,info:'Магический урон · '+magic+'   /   Физический · '+phys+'   /   Смешанный · '+(enemies.length-magic-phys)+'   /   Танки · '+tanks+'   /   Лечение или щиты · '+heal}
}




function officialPair(a,b){
 const stats=globalThis.FEEDS?.counters
 return stats?.date.slice(0,10)>=DB.patches[0].date?stats.pairs[a.slug+'|'+b.slug]||0:0
}
function dexPair(a,b){
 return !!(a.counter?.strong.some(z=>z.slug===b.slug)||b.counter?.weak.some(z=>z.slug===a.slug))
}
function evidence(a,b){
 if(officialPair(a,b)&&dexPair(a,b))return 'Согласовано · Moonton и MLBBDex'
 if(officialPair(a,b))return 'Moonton · 7 дней'
 if(a.counter?.editorial||b.counter?.editorial)return 'Справочная оценка'
 return 'MLBBDex · один источник'
}
function rankPicks(enemies,line,position='',partner='',tier='all',team=[],selected=null){
 const order=position?metaOrder(line,tier):[]
 const has=(a,b)=>dexPair(a,b)||officialPair(a,b)
 return DB.heroes.filter(h=>(!selected||selected.includes(h.slug))&&h.lanes.includes(line)&&!team.includes(h.slug)&&!(Array.isArray(partner)?partner:[partner]).includes(h.slug)&&!enemies.includes(h)).map(h=>{
 const good=[],bad=[],unclear=[]
 for(const e of enemies){
 const plus=has(h,e),minus=has(e,h)
 if(plus&&minus)unclear.push(e)
 else if(plus)good.push(e)
 else if(minus)bad.push(e)
 }
  const partners=partnersFor(h,position,partner,enemies,tier)
 const teamPairs=team.map(k=>H[k]).filter(x=>x&&pairSource(h,x,tier))
 return {h,good,bad,unclear,partners,teamPairs,measured:partners.filter(p=>pairSource(h,p,tier)===tier).length,metaIndex:order.includes(h)?order.indexOf(h):999,score:good.length-bad.length+Number(partners.length>0)+Number(teamPairs.length>0)}
 }).filter(x=>selected||x.good.length||x.partners.length||x.teamPairs.length).sort((a,b)=>b.score-a.score||b.teamPairs.length-a.teamPairs.length||b.partners.length-a.partners.length||a.bad.length-b.bad.length||b.measured-a.measured||a.metaIndex-b.metaIndex||a.h.ru.localeCompare(b.h.ru,'ru'))
}

function popularBuild(h,line){
 const g=h.guides[line]
 const top=[...g.core].sort((a,b)=>b.pickRate-a.pickRate)[0]||g
 const items=[],add=k=>{
 if(items.length>=6||!allowed(h.slug,k,items))return
 if(I[k].category==='Movement'&&items.some(v=>I[v].category==='Movement'))return
 items.push(k)
 }
 if(h.slug==='floryn')add('lantern-of-hope')
 const guide=g.items.map(match)
 add(guide.find(k=>I[k]?.category==='Movement')||analyse(h,line,[]).builds[1].list.find(k=>I[k].category==='Movement'))
 top.items.map(match).forEach(add)
 guide.forEach(add)
 analyse(h,line,[]).builds.forEach(b=>b.list.forEach(add))
 return {items,top}
}
function opponents(enemy,line){
 const result=[]
 for(const x of DB.heroes){
 if(x===enemy||!x.lanes.includes(line))continue
 const beats=(a,b)=>dexPair(a,b)||officialPair(a,b)
 if(beats(enemy,x))continue
 const all=beats(x,enemy)
 const ranks=Object.keys({...x.byTier,...enemy.byTier}).filter(k=>{
 const a=x.byTier?.[k],b=enemy.byTier?.[k]
 return (a?.strong.includes(enemy.slug)||b?.weak.includes(x.slug))&&!a?.weak.includes(enemy.slug)&&!b?.strong.includes(x.slug)
 })
 if(all||ranks.length)result.push({x,ranks,all})
 }
 return result.sort((a,b)=>Number(b.all)-Number(a.all)||b.ranks.length-a.ranks.length||a.x.ru.localeCompare(b.x.ru,'ru'))
}

function kitKey(group,name){
 return group+'-'+name.toLowerCase().replaceAll(' ','-')+(group==='emblems'?'-emblem':'')
}
function metaOrder(line,tier='all'){
 const pool=DB.heroes.filter(h=>h.lanes.includes(line)&&h.meta?.[tier])
 const score=h=>['winRate','pickRate','banRate'].reduce((sum,key,i)=>sum+(i?1:2)*pool.filter(y=>y.meta[tier][key]<h.meta[tier][key]).length,0)
 return [...pool].sort((a,b)=>score(b)-score(a)||b.meta[tier].winRate-a.meta[tier].winRate)
}
function pairSource(a,b,tier){
 const found=k=>a.pairs?.[k]?.includes(b.slug)||b.pairs?.[k]?.includes(a.slug)
 if(found(tier))return tier
 if(a.friends?.includes(b.slug)||b.friends?.includes(a.slug))return 'guide'
 return ''
}
function partnersFor(hero,position,partner,enemies,tier='all'){
 if(!position)return []
 const ids=Array.isArray(partner)?partner:partner?[partner]:[]
 return DB.heroes.filter(h=>h!==hero&&h.lanes.includes(position)&&(!ids.length||ids.includes(h.slug))&&!enemies.includes(h)&&pairSource(hero,h,tier))
}




// Each recipe path denotes one copy, even when two ingredients share a slug.
function shoppingPlan(key,owned,gold,free=6){
 const names=new Map(Object.values(I).map(x=>[x.name,x]))
 function branch(x,id,chain){
 if(!x||!x.price||x.old||chain.includes(x.slug))throw Error('recipe')
 const bought=owned.has(id)
 const children=bought?[]:x.recipe.map((n,i)=>branch(names.get(n),id+'.'+i,[...chain,x.slug]))
 const credit=bought?x.price:children.reduce((s,c)=>s+c.credit,0)
 if(credit>x.price)throw Error('price')
 const used=bought?1:children.reduce((s,c)=>s+c.used,0)
 return {x,id,bought,children,credit,used,cost:x.price-credit,fits:free>0||used>0}
 }
 const root=branch(I[key],'r',[])
 const nodes=[]
 function add(n){nodes.push(n);n.children.forEach(add)}
 add(root)
 const options=nodes.filter(n=>!n.bought&&n.fits)
 const affordable=options.filter(n=>n.cost<=gold).sort((a,b)=>b.x.price-a.x.price||a.cost-b.cost)
 const cheapest=options.slice().sort((a,b)=>a.cost-b.cost)[0]
 return {root,nodes,best:affordable[0],cheapest}
}
function threatGroups(enemies){
 const group=f=>enemies.filter(f)
 return {
 'Магический урон':group(x=>x.damageType==='Magic'),
 'Физический урон':group(x=>/^Ph/.test(x.damageType)),
 'Смешанный урон':group(x=>x.damageType==='Mixed'),
 'Контроль и инициация':group(x=>x.specialties.some(t=>['Control','Crowd Control','Initiator'].includes(t))),
 'Рывки и преследование':group(x=>x.specialties.some(t=>['Chase','Charge'].includes(t))),
 'Взрывной урон':group(x=>x.specialties.includes('Burst')),
 'Лечение или щиты':group(hasSustain),
 'Танки':group(x=>x.roles.includes('Tank'))
 }
}
function hasSustain(x){return 'estes angela floryn rafaela alice ruby uranus esmeralda alpha yu-zhong thamuz lapu-lapu alucard hylos minotaur kalea'.split(' ').includes(x.slug)}
function planMatch(h,lane,enemies,state,focus){
 const rival=enemies.find(x=>x.slug===focus)
 const result=analyse(h,lane,enemies,rival)
 const recommended=rival||state==='behind'?2:state==='ahead'?0:1
 const b=result.builds[recommended]
 const guard=b.list.find(k=>b.why[k]?.startsWith('Защита от')||b.why[k]?.startsWith('Против серии')||b.why[k]?.startsWith('Против физических')||b.why[k]?.startsWith('Против магического'))
 if(guard&&(state==='behind'||rival)){
 const start=h.slug==='floryn'?2:1
 b.list.splice(b.list.indexOf(guard),1)
 b.list.splice(state==='behind'?start:start+1,0,guard)
 }
 return {...result,recommended,guard,rival}
}
function componentAdvice(plan,h,rival,state,gold){
 if(!plan.best||plan.best===plan.root)return {choice:plan.best}
 const protection=state==='behind'||rival
 const wantMagic=rival?.damageType==='Magic'
 const offMagic=h.damageType==='Magic'
 const rank=n=>{
 const text=n.x.bonus||''
 if(protection){
 if(rival&&/защит/i.test(text)&&(wantMagic?/магич/i.test(text):/^Ph/.test(rival.damageType)&&/физич/i.test(text)))return 4
 if(/\bHP\b|ОЗ/i.test(text)&&!/реген/i.test(text))return 3
 }
 if(state==='ahead'&&(/адаптивн/i.test(text)||(offMagic?/магич.*сил/i.test(text):/физич.*атак/i.test(text))))return 2
 return 0
 }
 const choice=plan.nodes.filter(n=>n.fits&&!n.bought&&n.cost<=gold).sort((a,b)=>rank(b)-rank(a)||b.x.price-a.x.price)[0]
 return {choice,note:({4:'Защита от основного типа урона выбранного противника.',3:'Дополнительное здоровье для выживания.',2:'При преимуществе приоритет у усиления урона.'})[rank(choice)]}
}



// Qualitative coaching notes. No win-rate thresholds or inferred early-game numbers.
const phaseProfiles={}
function phaseGroup(peaks,ids,why,advice){
 for(const id of ids.split(' ')){
 if(phaseProfiles[id])throw Error('Duplicate stage '+id)
 phaseProfiles[id]={peaks,why,advice}
 }
}
phaseGroup('01','beatrix popol-and-kupa','Сильные короткие размены на линии помогают получить преимущество до полной сборки.',['Наказывайте за подход к миньонам, сохраняя путь отхода.','После зачистки давите на башню или помогите команде у реки.','Держите дистанцию и избегайте долгого обмена с расфармленным стрелком.'])
phaseGroup('0','brody clint','Сильные одиночные попадания помогают давить на линии до того, как соперник соберёт предметы для затяжного боя.',['Наказывайте за подход к миньонам, сохраняя путь отхода.','После зачистки давите на башню или помогите команде у реки.','Держите дистанцию и избегайте долгого обмена с расфармленным стрелком.'])
phaseGroup('2','miya layla lesley moskov hanabi wanwan irithel natan','Урон заметно зависит от сочетания предметов и возможности непрерывно атаковать.',['Ставьте безопасный фарм выше рискованных разменов.','После основных покупок присоединяйтесь к боям за объекты.','Атакуйте из-за союзников. Не тратьте защиту до попытки врыва.'])
phaseGroup('12','bruno melissa ixia obsidia','Первые ключевые предметы усиливают урон, а в командных боях появляется больше возможностей его реализовать.',['Собирайте золото и следите за подходами из реки.','После ключевой покупки ищите бой рядом с союзниками.','Заранее выберите безопасную позицию для нанесения урона.'])
phaseGroup('2','claude karrie','Сочетание предметов на частые попадания позволяет дольше поддерживать высокий урон по плотным целям.',['Собирайте золото и следите за подходами из реки.','После ключевой покупки ищите бой рядом с союзниками.','Заранее выберите безопасную позицию для нанесения урона.'])
phaseGroup('2','aldous cecilion','Герой усиливается по мере накопления зарядов. Длительность игры сама по себе их не даёт.',['Старайтесь не пропускать возможности набрать заряды.','Совмещайте набор зарядов с выходами к команде.','Используйте накопленное преимущество, не рискуя жизнью ради одного удара.'])
phaseGroup('2','argus sun zilong aulus','Предметы и уровни особенно важны для серии базовых атак и давления на боковой линии.',['Сохраняйте здоровье и добирайте опыт.','Давите на свободную линию, пока видны опасные враги.','Угрожайте строениям или заходите в бой после вражеского контроля.'])
phaseGroup('01','barats baxia balmond hylos gloo terizla yu-zhong uranus esmeralda arlott paquito cici benedetta martis sora','Герой может создавать давление в первых стычках, пока противники ещё собирают основные предметы.',['Обменивайтесь уроном при доступных навыках и следите за подкреплением.','Занимайте подходы к объектам до начала боя.','Не преследуйте цель в одиночку. Отсекайте врагов от своих источников урона.'])
phaseGroup('0','grock hilda jawhead khaleed thamuz dyrroth freya','Особенно выгодны первые короткие стычки за пространство и ресурсы, когда соперники ещё не собрали защиту.',['Обменивайтесь уроном при доступных навыках и следите за подкреплением.','Занимайте подходы к объектам до начала боя.','Не преследуйте цель в одиночку. Отсекайте врагов от своих источников урона.'])
phaseGroup('01','fanny nolan julian suyou harley granger','Возможность быстро навязать размен особенно полезна до появления защиты у противников.',['Ищите изолированную цель после открытия основных навыков.','Переносите преимущество на соседние линии и объекты.','Дождитесь расхода контроля и заранее продумайте выход.'])
phaseGroup('0','selena natalia','Угроза неожиданного нападения особенно ценна, пока противники встречаются по одному и обзор ограничен.',['Ищите изолированную цель после открытия основных навыков.','Переносите преимущество на соседние линии и объекты.','Дождитесь расхода контроля и заранее продумайте выход.'])
phaseGroup('1','aamon gusion hayabusa helcurt hirara joy lancelot saber yin hanzo kadita guinevere leomord','После открытия основной комбинации легче наказывать одиночные перемещения между линиями.',['Наберите уровни и берегите ресурсы для полной комбинации.','Ищите одиночные цели на переходах между линиями.','Не входите первым в пятерых. Сохраните путь отхода.'])
phaseGroup('12','karina alucard masha roger yi-sun-shin','С предметами легче добирать цели после первой волны чужих навыков.',['Сосредоточьтесь на фарме и безопасных разменах.','Заходите с фланга после начала драки.','Отследите защитные навыки соперника до атаки на главную цель.'])
phaseGroup('2','ling','После ключевых покупок можно быстро добивать изолированные цели и давить на дальние линии.',['Сосредоточьтесь на фарме и безопасных разменах.','Заходите с фланга после начала драки.','Отследите защитные навыки соперника до атаки на главную цель.'])
phaseGroup('1','alpha fredrinn badang lapu-lapu lukas phoveus silvanna edith x-borg bane','С открытым ультимейтом особенно полезны плотные стычки за первые крупные объекты.',['Получите опыт и не отдавайте волну без причины.','Подготовьте навыки к бою за объект и дождитесь поддержки.','Ищите фланг или прикрывайте союзного стрелка.'])
phaseGroup('12','akai atlas belerick carmilla tigreal gatotkaca khufra lolita minotaur ruby minsitthar marcel','Контроль нескольких целей становится особенно ценным, когда команды собираются вокруг объектов.',['Прикрывайте союзника и контролируйте подходы.','Начинайте бой, если союзники в радиусе помощи.','Сохраните контроль для решающего входа или защиты своего стрелка.'])
phaseGroup('12','chou franco kaja','Изоляция одной цели особенно полезна перед командным боем или попыткой забрать Лорда.',['Угрожайте контролем из безопасной позиции.','Создавайте локальный перевес вместе с союзником.','Ловите цель до боя и проверяйте, успевает ли команда поддержать.'])
phaseGroup('1','chip johnson kalea mathilda angela estes floryn rafaela','Во время частых ротаций можно быстро поддержать союзника и изменить исход небольшой драки.',['Помогите союзникам получить безопасный старт.','Следите за мини-картой и поддерживайте бой за объект.','Не оставляйте главного союзного героя без прикрытия.'])
phaseGroup('12','diggie faramis','Командная защита особенно важна в групповых боях, когда один удачный ответ меняет исход драки.',['Контролируйте подходы к линии и избегайте лишних потерь здоровья.','Согласуйте момент защиты с союзниками.','Берегите ключевой навык для основной атаки соперника.'])
phaseGroup('01','vexana gord','Давление навыками и зачистка волн помогают первыми выйти с линии к реке.',['Контролируйте волну и не теряйте обзор флангов.','Занимайте узкие проходы перед объектом.','Держитесь рядом с союзниками и оставьте контроль на случай врыва.'])
phaseGroup('0','lylia valir','Контроль пространства и давление на первых волнах позволяют раньше помочь у реки.',['Контролируйте волну и не теряйте обзор флангов.','Занимайте узкие проходы перед объектом.','Держитесь рядом с союзниками и оставьте контроль на случай врыва.'])
phaseGroup('1','aurora eudora kagura luo-yi nana pharsa valentina yve zetian zhuxin zhask odette','После открытия ключевых навыков особенно выгодны ротации и бои в ограниченном пространстве.',['Набирайте опыт и поддерживайте контроль реки.','Соединяйте свои навыки с контролем союзников.','Следите за флангами и не отдавайте все навыки в первую видимую цель.'])
phaseGroup('12','alice chang-e cyclops harith kimmy lunox novaria vale','С предметами возрастает ценность повторного применения навыков в затяжных боях.',['Сохраняйте ресурсы для зачистки волн.','После основных покупок помогайте команде удерживать пространство.','Старайтесь пережить первый обмен и провести следующую серию навыков.'])
phaseGroup('2','xavier','При полной сборке особенно ценны повторные применения дальних навыков при обороне и осаде базы.',['Сохраняйте ресурсы для зачистки волн.','После основных покупок помогайте команде удерживать пространство.','Старайтесь пережить первый обмен и провести следующую серию навыков.'])
const stageWords=['Начало','Середина','Поздняя игра']
function phaseLabel(h){
 const p=phaseProfiles[h.slug]
 return p?[...p.peaks].map(i=>stageWords[i]).join(' + '):'Нет оценки'
}

