// Serve the static dist/ build on localhost before running this check.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const url=process.argv[2]||'http://127.0.0.1:4280/'

async function run(){
  const browser=await launchChrome()
  try{
    const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true})
    const first=await context.newPage()
    await first.goto(url)
    await first.waitForSelector('#play')
    await first.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated')
    const startup=await first.evaluate(()=>({
      required:document.head.dataset.startup.split(' ').sort(),
      loaded:[...document.querySelectorAll('script[src],link[rel=modulepreload],link[rel=stylesheet]')]
        .map(el=>el.getAttribute('src')||el.getAttribute('href')).sort()
    }))
    assert.deepEqual(startup.required,startup.loaded,'Offline updates must include exactly the lobby scripts and styles')
    // Some Playwright versions treat a pending promise as a truthy
    // predicate. Poll the actual cache results before cutting the network.
    await first.evaluate(async()=>{
      const lobby=[...document.querySelectorAll('script[src],link[rel=modulepreload],link[rel=stylesheet],.brand')]
      const icons=['settings-voice','ping-chat','map-recall','select-jungle','practice-light','select-down']
      const paths=['index.html','manifest.json','assets/audio/button.wav',document.querySelector('link[rel=icon]').href,
        ...lobby.map(el=>el.src||el.href),...icons.map(name=>'assets/'+name+'.png')]
      const end=performance.now()+30000
      for(;;){
        const stored=await Promise.all(paths.map(url=>caches.match(url,{ignoreSearch:true})))
        if(stored.every(Boolean))return
        if(performance.now()>=end)throw Error('Missing from cache: '+paths.filter((_,i)=>!stored[i]).join(', '))
        await new Promise(resolve=>setTimeout(resolve,100))
      }
    })
    // A new tab cannot rely on the page's in-memory modules or HTTP cache.
    const cdp=await context.newCDPSession(first)
    await cdp.send('Network.clearBrowserCache')
    await first.close()
    await context.setOffline(true)
    const page=await context.newPage()
    const failures=[]
    page.on('requestfailed',r=>failures.push(r.url()))
    await page.goto(url)
    assert.equal(await page.locator('#play').count(),1,'Offline lobby failed to start. Missing '+failures.join(', '))
    assert.equal(await page.locator('main').evaluate(el=>getComputedStyle(el).position),'fixed')
    assert.ok(await page.locator('.brand').evaluate(el=>el.naturalWidth>0))
    await page.tap('#guide')
    await page.waitForSelector('.howTo')
    const broken=await page.locator('.howTo img').evaluateAll(async icons=>{
      await Promise.allSettled(icons.map(icon=>icon.decode()))
      return icons.filter(icon=>!icon.naturalWidth).map(icon=>icon.src)
    })
    assert.deepEqual(broken,[])
    assert.deepEqual(failures,[])
    console.log('Offline lobby and guide OK after one visit')
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
