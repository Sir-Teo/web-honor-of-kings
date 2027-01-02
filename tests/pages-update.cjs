// Run after node tools/build.mjs. Serve two revisions on the same loopback
// origin so the installed service worker sees a real deployment in progress.
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {readFileSync}=require('node:fs')
const {createServer}=require('node:http')
const {once}=require('node:events')
const {launchChrome}=require('./launch-browser.cjs')

const read=file=>readFileSync('dist/'+file,'utf8')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,16)
const html=read('index.html'),manifest=read('manifest.json')
const entry=JSON.parse(read('deployment.json')).entry
const files=JSON.parse(manifest)
const nextEntry='app-next.js',script=read(entry)+'\nwindow.updatedLobby=true;'
const updated={...files,[nextEntry]:hash(script)}
delete updated[entry]
const listing=JSON.stringify(updated)
const nextHTML=html.replaceAll(entry,nextEntry).replace(hash(manifest),hash(listing))
// Earlier Pages builds listed the manifest revision but no startup list.
const legacyHTML=nextHTML.replace(/ data-startup="[^"]+"/,'')

let phase='first'
const types={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',
  png:'image/png',woff2:'font/woff2',wav:'audio/wav'}
const server=createServer((req,res)=>{
  const file=req.url.split('?')[0].slice(1)||'index.html'
  res.setHeader('Content-Type',types[file.split('.').pop()]||'application/octet-stream')
  if(phase==='plain HTML'&&file==='index.html'||phase==='plain script'&&file===nextEntry)
    res.setHeader('Content-Type','text/plain')
  res.setHeader('Cache-Control','no-store')
  if(phase==='outage'||file===nextEntry&&(phase==='broken'||phase==='legacy')){
    res.writeHead(503)
    return res.end('temporarily unavailable')
  }
  if(file==='index.html'){
    if(phase==='legacy')return res.end(legacyHTML)
    if(phase==='interrupted'){
      res.write('<!doctype html><head>')
      return setTimeout(()=>res.destroy(),50)
    }
    return res.end(phase==='first'?html:nextHTML)
  }
  if(file==='manifest.json')return res.end(phase==='first'?manifest:listing)
  if(file===nextEntry)return res.end(script)
  if(file==='sw.js'||Object.hasOwn(files,file))return res.end(readFileSync('dist/'+file))
  res.writeHead(404)
  res.end()
})

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    const root='http://127.0.0.1:'+server.address().port+'/'
    const context=await browser.newContext()
    const tab=await context.newPage()
    await tab.goto(root)
    await tab.waitForSelector('#play')
    await tab.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated')
    await tab.evaluate(async()=>{
      const required=document.head.dataset.startup.split(' ').concat('index.html')
      const end=performance.now()+30000
      while(performance.now()<end){
        const stored=await Promise.all(required.map(file=>caches.match(file,{ignoreSearch:true})))
        if(stored.every(Boolean))return
        await new Promise(resolve=>setTimeout(resolve,100))
      }
      throw Error('Initial lobby was not cached')
    })
    const stored=()=>tab.evaluate(async()=>(await caches.match('index.html')).text())
    assert.equal(await stored(),html)
    const peer=await context.newPage()
    phase='broken'
    await Promise.all([tab.reload(),peer.goto(root+'index.html?returning')])
    for(const page of [tab,peer])assert.equal(await page.locator('#play').count(),1,'Missing lobby during update')
    await peer.close()
    assert.equal(await stored(),html)
    for(phase of ['interrupted','outage','plain HTML','plain script','legacy']){
      await tab.reload()
      assert.equal(await tab.locator('#play').count(),1,'Missing lobby during '+phase)
      assert.equal(await stored(),html)
    }
    phase='recovered'
    await tab.reload()
    assert.equal(await tab.evaluate(()=>window.updatedLobby),true)
    assert.equal(await stored(),nextHTML)
    // Exercise the editor on the recovered build. Its shadow root needs
    // the versioned HUD stylesheet even when the lobby already has it.
    await tab.setViewportSize({width:844,height:390})
    await tab.click('#settings')
    await tab.click('.editLayout')
    const styles=await tab.locator('.layoutPreview').evaluate(el=>[
      document.head.querySelector('link[rel="stylesheet"]').href,
      el.shadowRoot.querySelector('link[rel="stylesheet"]').href
    ])
    assert.equal(styles[1],styles[0],'Touch editor requested a different stylesheet')
    await tab.waitForFunction(()=>document.querySelector('.layoutPreview').shadowRoot
      .querySelector('#attack')?.clientWidth>50)
    const session=await context.newCDPSession(tab)
    await session.send('Network.clearBrowserCache')
    await tab.close()
    await context.setOffline(true)
    const offline=await context.newPage()
    await offline.goto(root)
    await offline.waitForSelector('#play')
    assert.equal(await offline.evaluate(()=>window.updatedLobby),true)
    console.log('Concurrent update, interrupted HTML, 503, MIME and legacy fallback, editor and offline restart OK')
  }finally{
    server.close()
    server.closeAllConnections()
    await browser.close()
  }
}
run().catch(error=>{console.error(error);process.exitCode=1})
