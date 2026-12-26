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
    await first.waitForFunction(async()=>{
      const lobby=[...document.querySelectorAll('script[src],link[rel=modulepreload],link[rel=stylesheet],.brand')]
      const stored=await Promise.all(lobby.map(el=>caches.match(el.src||el.href,{ignoreSearch:true})))
      return stored.every(Boolean)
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
    console.log('Offline lobby and guide OK after one visit')
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
