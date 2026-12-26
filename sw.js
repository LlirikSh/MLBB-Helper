const name='helper-'+self.registration.scope+'-v16'
self.oninstall=e=>e.waitUntil((async()=>{
 const c=await caches.open(name)
 await c.addAll(['./','index.html','app.js','learn.js','pro.js','config.js','channel.js','data/pro.js','engine.js','update.js','sources.js','data/feeds.js','style.css','manifest.webmanifest','data/game.js','img/banner.webp'])
 const db=JSON.parse((await (await c.match('data/game.js')).text()).split('globalThis.DB=')[1])
 const files=[...db.heroes,...db.items,...db.heroes.flatMap(h=>h.skills.filter(s=>s.art).map(s=>({slug:s.art})))].map(x=>'img/'+x.slug+'.webp')
 files.push('img/athena-s-shield.webp',...["img/emblems-all-emblem.webp","img/emblems-assassin-emblem.webp","img/emblems-fighter-emblem.webp","img/emblems-mage-emblem.webp","img/emblems-marksman-emblem.webp","img/emblems-support-emblem.webp","img/emblems-tank-emblem.webp","img/spells-aegis.webp","img/spells-arrival.webp","img/spells-execute.webp","img/spells-flameshot.webp","img/spells-flicker.webp","img/spells-inspire.webp","img/spells-petrify.webp","img/spells-purify.webp","img/spells-retribution.webp","img/spells-revitalize.webp","img/spells-sprint.webp","img/spells-vengeance.webp","img/talents-agility.webp","img/talents-bargain-hunter.webp","img/talents-brave-smite.webp","img/talents-concussive-blast.webp","img/talents-fatal.webp","img/talents-festival-of-blood.webp","img/talents-firmness.webp","img/talents-focusing-mark.webp","img/talents-impure-rage.webp","img/talents-inspire.webp","img/talents-killing-spree.webp","img/talents-lethal-ignition.webp","img/talents-master-assassin.webp","img/talents-pull-yourself-together.webp","img/talents-quantum-charge.webp","img/talents-rupture.webp","img/talents-seasoned-hunter.webp","img/talents-swift.webp","img/talents-temporal-reign.webp","img/talents-tenacity.webp","img/talents-thrill.webp","img/talents-vitality.webp","img/talents-war-cry.webp","img/talents-weakness-finder.webp","img/talents-weapon-master.webp","img/talents-weapons-master.webp","img/talents-wilderness-blessing.webp"])
 while(files.length)await c.addAll(files.splice(0,12))
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 const r=e.request
 if(!r.url.startsWith(self.registration.scope)||r.method!=='GET')return
 e.respondWith((async()=>{
 const c=await caches.open(name)
 try{
 const res=await fetch(r,{cache:'no-cache'})
 if(!res.ok)throw Error()
 if(r.url.endsWith('/data/game.js'))JSON.parse((await res.clone().text()).split('globalThis.DB=')[1])
 await c.put(r,res.clone());return res
 }catch{return r.cache==='no-store'?Response.error():await c.match(r)||Response.error()}
 })())
}







