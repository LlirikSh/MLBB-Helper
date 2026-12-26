import {spawn} from 'node:child_process'
import './serve.mjs'
let running=false
async function cycle(){
 if(running)return
 running=true
 try{
 for(const file of ['sync.mjs','test.mjs','build.mjs','publish.mjs']){
 const status=await new Promise((ok,fail)=>{
 const child=spawn(process.execPath,[file],{stdio:'inherit'})
 child.once('error',fail);child.once('exit',ok)
 })
 if(status!==0)throw Error(file)
 }
 console.log('Обновлено',new Date().toISOString())
 }catch(e){console.error('Не завершено',e.message)}finally{running=false}
}
cycle()
setInterval(cycle,10800000)
