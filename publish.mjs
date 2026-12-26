import fs from 'node:fs'
import './data/game.js'
import './data/feeds.js'
import './data/pro.js'
const dir='channel'
fs.mkdirSync(dir,{recursive:true})
const report=fs.existsSync('data/status.json')?JSON.parse(fs.readFileSync('data/status.json')):{}
const rev=new Date().toISOString()
const save=(name,data)=>{
 const tmp=dir+'/'+name+'.tmp'
 fs.writeFileSync(tmp,JSON.stringify(data))
 fs.renameSync(tmp,dir+'/'+name)
}
save('snapshot.json',{schema:1,rev,db:DB,feeds:FEEDS,pro:PRO,report})
save('latest.json',{schema:1,rev,patch:DB.patches[0].version})
