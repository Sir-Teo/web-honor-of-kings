// Trigger real watch events in an isolated directory, never in the checkout.
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {mkdtemp,writeFile,rm}=require('node:fs/promises')
const {tmpdir}=require('node:os')
const {join}=require('node:path')
const launch=require('./launch-browser.cjs')

async function run(){
  const {developmentServer}=await import('../tools/dev.mjs')
  const browser=await launch()
  const dir=await mkdtemp(join(tmpdir(),'hok-watch-'))
  const server=developmentServer(dir)
  try{
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    const url='http://127.0.0.1:'+server.address().port+'/'
    const image=await fetch(url+'assets/166.png',{method:'HEAD'})
    assert.equal(image.status,200)
    assert.equal(image.headers.get('cache-control'),'no-cache')
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true})
    page.setDefaultTimeout(15000)
    const errors=[],scripts=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(r.resourceType()==='script')scripts.push(new URL(r.url()).pathname)})
    await page.goto(url+'?hero=Angela&opponent=166&player=max,unlimited&enemy=guard')
    await page.waitForSelector('#score time')
    assert.ok(!scripts.includes('/client.js')&&!scripts.includes('/lobby.js'))
    const panel=page.locator('.practicePanel')
    async function checkPractice(){
      await page.tap('#training')
      assert.match(await panel.innerText(),/You · Angela[\s\S]*Enemy · Arthur/)
      assert.match(await panel.locator('.trainees small').first().innerText(),/Lv\. 15/)
      for(const [side,key] of [['Your hero','unlimited'],['Enemy','guard']]){
        const button=panel.locator(`section[aria-label="${side}"] [data-action="${key}"]`)
        assert.equal(await button.getAttribute('aria-pressed'),'true')
      }
    }
    await checkPractice()
    await page.evaluate(()=>{window.previewPanel=document.querySelector('.practicePanel')})
    await page.route('**/ui.css?update=*',async route=>{
      const response=await route.fetch()
      await route.fulfill({response,body:await response.text()+'\n:root{--preview-probe:updated}'})
    })
    await writeFile(join(dir,'ui.css'),'test')
    await page.waitForFunction(()=>getComputedStyle(document.documentElement).getPropertyValue('--preview-probe')==='updated')
    await page.waitForFunction(()=>document.querySelectorAll('link[href^="ui.css"],link[href*="/ui.css"]').length===1)
    assert.ok(await page.evaluate(()=>window.previewPanel===document.querySelector('.practicePanel')))
    assert.ok(await panel.isVisible())
    const reload=page.waitForEvent('framenavigated',f=>f===page.mainFrame())
    await writeFile(join(dir,'game.js'),'test')
    await reload
    await page.waitForSelector('#score time')
    assert.equal(await page.title(),'Angela vs Arthur · Practice')
    assert.equal(await page.evaluate(()=>!!window.previewPanel),false)
    await checkPractice()
    await page.goto(url)
    await page.waitForSelector('#play')
    await page.goto(url+'?hero=unknown')
    await page.waitForSelector('pre:has-text("Unknown hero")')
    await page.goto(url+'?hero=166&enemy=unknown')
    await page.waitForSelector('pre:has-text("Unknown enemy option")')
    assert.deepEqual(errors,[])
    console.log('Practice settings, live CSS, matchup reload, asset caching, lobby and invalid options passed')
  }finally{
    await browser.close()
    server.close()
    server.closeAllConnections()
    await rm(dir,{recursive:true,force:true})
  }
}
run().catch(error=>{console.error(error);process.exitCode=1})
