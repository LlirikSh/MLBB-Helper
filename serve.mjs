import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
export const server=http.createServer((r,res)=>{
 const f=path.resolve('.'+(r.url==='/'?'/index.html':r.url))
 if(!f.startsWith(process.cwd()+path.sep)||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return}
 if(['/channel/latest.json','/channel/snapshot.json','/data/pro.json'].includes(r.url)){
 res.setHeader('Access-Control-Allow-Origin','*')
 res.setHeader('Cache-Control','no-store')
 }
 res.setHeader('Content-Type',({'.json':'application/json','.webp':'image/webp','.js':'text/javascript','.css':'text/css','.html':'text/html','.webmanifest':'application/manifest+json'})[path.extname(f)]||'text/plain')
 fs.createReadStream(f).pipe(res)
}).listen(8173,'127.0.0.1',()=>console.log('http://127.0.0.1:8173'))
