import fs from 'node:fs'
import './update.js'
const root='https://raw.githubusercontent.com/achedon12/mlbb/main/'
const labels=JSON.parse(fs.readFileSync('labels.json'))
const queue=[]
function icon(x,url){
 const file='img/'+x.slug+'.webp'
 if(url&&!fs.existsSync(file))queue.push(async()=>{
 const r=await fetch(root+'public'+url)
 if(!r.ok)throw Error(file)
 const bytes=Buffer.from(await r.arrayBuffer())
 if(bytes.toString('ascii',8,12)!=='WEBP')throw Error(file)
 fs.writeFileSync(file,bytes)
 })
}
const previous=JSON.parse(fs.readFileSync('data/game.js','utf8').split('globalThis.DB=')[1])
let data=previous, dex=false, hub=false, pro=false
try{
 const fresh=await loadSnapshot(labels,icon)
 fresh.patches=combineNotes(fresh.patches,previous.patches)
 if(!previous.heroes.every(h=>fresh.heroes.some(x=>x.slug===h.slug)))throw Error('partial')
 if(fresh.date<previous.date||fresh.sync<previous.sync||fresh.patches[0].date<previous.patches[0].date)throw Error('older')
 await Promise.all(Array.from({length:6},async()=>{while(queue.length)await queue.pop()()}))
 data=fresh;dex=true
}catch(err){console.warn('Snapshot:',err.message);try{data=await notesOnly(previous)}catch(error){console.warn(error.message)}}
import {extraNotes} from './mini.mjs'
try{data.patches=combineNotes(await extraNotes(data),data.patches);hub=true}catch(e){console.warn('MLBB Hub',e.message)}
fs.writeFileSync('data/game.js','globalThis.DB='+JSON.stringify(data))
console.log(data.patches[0].version,data.pending,data.date,data.heroes.length,data.items.length,data.patches.length)
import './sources.js'
const old=fs.existsSync('data/feeds.js')?JSON.parse(fs.readFileSync('data/feeds.js','utf8').split('globalThis.FEEDS=')[1]):{}
const {next,report}=await syncFeeds(data,old)
console.log(report)
if(data===previous&&!Object.values(report).some(Boolean))throw Error('No sources available')
fs.writeFileSync('data/feeds.js','globalThis.FEEDS='+JSON.stringify(next))


import {collect} from './collect.mjs'
try{await collect(data);pro=true}catch(e){console.warn('Сохранена копия сборок',e.message)}

fs.writeFileSync('data/status.json',JSON.stringify({...report,dex,hub,pro}))
