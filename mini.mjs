const root='https://mlbbhub.com/patch-notes'
async function html(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(16000)})
 if(!r.ok||r.url!==url)throw Error(url)
 return r.text()
}
const clean=s=>s.replace(/<[^>]+>/g,' ').replace(/&#x27;/g,"'").replace(/\s+/g,' ').trim()
const ru=s=>clean(s).replace('Skill ','Навык ').replace('Passive','Пассивный навык').replace('Ultimate','Ультимейт').replace('Cooldown','Перезарядка').replace('Base Damage','Базовый урон').replace("Frozen Moment's Duration",'Длительность остановки времени').replace('HP Recovered per Heal','Восстановление HP').replace('Damage per Basic Attack','Урон базовой атаки').replace('at all levels','на всех уровнях').replaceAll('Hero Level','уровень героя').replaceAll('Total Physical Attack','общей физической атаки').replace(/(\d)s\b/g,'$1 с')
export async function extraNotes(db){
 const list=await html(root)
 const versions=new Set([...list.matchAll(/href="\/patch-notes\/original\/(\d+\.\d+\.\d+[a-z])"/g)].map(m=>m[1]))
 const out=[]
 for(const version of versions){
 if(version.startsWith("1.")||!db.patches.some(p=>p.version===version.slice(0,-1))||db.patches.some(p=>p.version===version))continue
 const link=root+'/original/'+version
 const page=await html(link)
 if(!page.includes('>Original Server</span><time '))continue
 const date=page.match(/<time datetime="(\d{4}-\d\d-\d\d)"/i)?.[1]
 const area=page.split('id="hero-changes-heading"')[1]?.split('<h2')[0]||''
 const adjustments=[],rows=[]
 for(const block of area.split('<h3').slice(1)){
 const kind=clean(block.split('</h3>')[0]).match(/(Buffs|Nerfs|Adjusts)/)?.[1]
 if(!kind)continue
 for(const part of block.split('href="/heroes/').slice(1)){
 const name=clean(part.split('</a>')[0].split('">').pop())
 const h=db.heroes.find(x=>x.name===name)
 if(!h)continue
 const sections=[]
 for(const m of part.matchAll(/<span class="font-heading font-semibold text-text-muted">([^<]+)<\/span><span[^>]*>(.*?)<\/span><\/p>(?:<div class="mt-1.5[^>]*>)?<p[^>]*>(.*?→.*?)<\/p>/gs)){
 const [before,after]=ru(m[3]).split(/\s*→\s*/)
 if(!before||!after)continue
 const label=ru(m[2])
 sections.push({name:ru(m[1]),changes:[{label,before,after}]})
 rows.push(h.ru+' · '+ru(m[1])+' · '+label+' '+before+' → '+after)
 }
 if(sections.length)adjustments.push({slug:h.slug,name:h.name,type:kind.slice(0,-1).toLowerCase(),sections})
 }
 }
 if(date&&rows.length&&adjustments.length===Number(clean(area).match(/Hero Changes (\d+)/)?.[1])&&rows.length===(area.match(/→/g)||[]).length)
 out.push({version,date,link,adjustments,parts:{},body:rows.join('\n')})
 }
 return out
}


