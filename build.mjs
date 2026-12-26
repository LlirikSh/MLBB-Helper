import fs from 'node:fs'
const read=x=>fs.readFileSync(x,'utf8')
const img=Object.fromEntries(fs.readdirSync('img').map(x=>[x.slice(0,-5),'data:image/webp;base64,'+fs.readFileSync('img/'+x).toString('base64')]))
const js='const images='+JSON.stringify(img)+';\n'+['data/game.js','update.js','data/feeds.js','sources.js','engine.js','learn.js','data/pro.js','pro.js','config.js','channel.js','app.js'].map(read).join(';\n').replace("src=\"img/'+esc(x.slug)+'.webp","src=\"'+images[x.slug]+'").replace("if('serviceWorker'in navigator","if(false")
fs.writeFileSync('MLBB-Helper.html',read('index.html').replace(/<link.*<\/head>/,()=>'<style>'+read('style.css').replace('img/banner.webp',img.banner)+'</style></head>').replace(/<script src=.*<\/script>/,()=>'<script>'+js.replaceAll('</script','<\\/script')+'</script>'))


