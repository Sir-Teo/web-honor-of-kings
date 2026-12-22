// Start with an empty Chrome cache. Return to the same draft screen after
// each match so the memory samples include the same foreground UI.
const assert=require('node:assert/strict')
const {launchChrome}=require('../tests/launch-browser.cjs')

async function run(){
  const browser=await launchChrome()
  try{
    const mobile=process.env.MOBILE==='1'
    const page=await browser.newPage(mobile?
      {viewport:{width:844,height:390},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:720}})
    const session=await page.context().newCDPSession(page)
    if(mobile){
      await session.send('Network.enable')
      await session.send('Network.emulateNetworkConditions',{
        offline:false,latency:4,downloadThroughput:5000000,uploadThroughput:1500000
      })
    }
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    await page.addInitScript(seed=>{
      Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
      // The number of random draws in a match varies with frame timing.
      window.nextDraft=n=>{seed=83+n}
      performance.setResourceTimingBufferSize(12000)
    },mobile?63:83)
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.locator('#play').waitFor()
    const preview='.stage[aria-busy=false] canvas'
    const measure=(button,selector,intermediate)=>page.evaluate(({button,selector,intermediate})=>new Promise((resolve,reject)=>{
      let milestone
      const observer=new MutationObserver(()=>{
        if(!milestone&&intermediate&&document.querySelector(intermediate))milestone=performance.now()
        if(!document.querySelector(selector))return
        const end=performance.now()
        clearTimeout(timer)
        observer.disconnect()
        const entries=performance.getEntriesByType('resource')
        const ms=Math.round(end-start)
        if(intermediate){
          const scripts=entries.filter(entry=>entry.startTime>=start&&entry.responseEnd<=milestone&&entry.name.endsWith('.js')).length
          resolve({ms,roster:Math.round(milestone-start),scripts})
          return
        }
        const kb=Math.round(entries.reduce((sum,r)=>sum+r.encodedBodySize,0)/1000)
        resolve({ms,kb,requests:entries.length})
      })
      const timer=setTimeout(()=>{
        observer.disconnect()
        reject(Error('Timed out waiting for '+selector))
      },60000)
      observer.observe(document.body,{childList:true,subtree:true,attributes:true})
      const start=performance.now()
      document.querySelector(button).click()
    }),{button,selector,intermediate})
    const draft=await measure('#play',preview,'.roster button')
    console.log('Play to roster',{ms:draft.roster,scripts:draft.scripts,previewMs:draft.ms})
    // Do not keep handles to the HUD or Match. A single handle can keep
    // every listener and the entire simulation reachable across exits.
    const results=[]
    for(let match=1;match<=5;match++){
      const load=await measure('.confirm button','#score b')
      if(match===1)console.log('Through first HUD',{ms:draft.ms+load.ms,kb:load.kb,requests:load.requests})
      if(match===1)await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        window.matches=[]
        Match.prototype.tick=function(dt){
          if(matches.at(-1)?.deref()!==this)matches.push(new WeakRef(this))
          return tick.call(this,dt)
        }
      })
      await page.waitForFunction(n=>matches.length===n,match)
      // The first match streams reserve units after the HUD appears.
      // Include them in the retained cache, even on a slow connection.
      if(match===1)await page.waitForFunction(()=>performance.getEntriesByType('resource')
        .some(entry=>entry.name.endsWith('/storm-spell2.json')))
      await page.waitForTimeout(800)
      await page.keyboard.press('Escape')
      await page.locator('#leave').waitFor()
      await page.evaluate(n=>{
        nextDraft(n)
        document.querySelector('#leave').click()
      },match)
      await page.locator(preview).waitFor()
      let live
      for(let i=0;i<8;i++){
        await page.waitForTimeout(250)
        await session.send('HeapProfiler.collectGarbage')
        await session.send('HeapProfiler.collectGarbage')
        live=await page.evaluate(()=>matches.filter(ref=>ref.deref()).length)
        if(!live)break
      }
      const {usedSize,backingStorageSize}=await session.send('Runtime.getHeapUsage')
      const {jsEventListeners}=await session.send('Memory.getDOMCounters')
      const mb=bytes=>Math.round(bytes/1e5)/10
      results.push({match,'confirm to HUD ms':load.ms,'heap MB':mb(usedSize),
        'backing storage MB':mb(backingStorageSize),listeners:jsEventListeners,live})
    }
    console.table(results)
    assert.deepEqual(errors,[])
    assert.equal(results.at(-1).live,0,'A previous match is still reachable')
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
