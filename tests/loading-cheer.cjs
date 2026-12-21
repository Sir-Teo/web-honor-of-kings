const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4180/'
const capture=process.env.BOW_CAPTURE
async function run(){
  const browser=await launch()
  try{
    for(const touch of [false,true]){
      const p=await browser.newPage({hasTouch:touch,viewport:{width:1280,height:720}})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(15000)
      await p.goto(url)
      await p.evaluate(async()=>{
        const {loadingScreen}=await import('./loading.js'),{loading}=await import('./match-ui.js')
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const main=document.querySelector('main')
        main.className='battle'
        window.mount=(quality,solo=false)=>{
          window.controller?.abort()
          const g=new Match(heroes[0],{},null,heroes,{},undefined,{},solo?heroes[1]:undefined)
          main.innerHTML=loading(g)
          window.controller=new AbortController()
          window.ui=loadingScreen(main.firstElementChild,g,{quality},controller.signal)
        }
        mount('standard')
        ui.cheers.progress(36)
        ui.cheers.progress(20)
      })
      assert.equal(await p.locator('.cheerFaces img').count(),2)
      if(touch)await p.tap('.cheerButton')
      else await p.keyboard.press('j')
      await p.keyboard.press('j')
      assert.ok(await p.locator('.cheerButton').isDisabled())
      await p.locator('.cheerButton').dispatchEvent('click')
      assert.equal(await p.locator('.cheerFaces img').count(),3)
      await p.evaluate(()=>{
        ui.cheers.progress(100)
        ui.cheers.progress(100)
        for(const a of document.querySelector('.cheerRow').getAnimations({subtree:true})){
          a.pause()
          a.currentTime=500
        }
      })
      assert.equal(await p.locator('.cheerFaces img').count(),5)
      assert.equal(await p.textContent('.cheerAction output'),'5 / 5')
      assert.ok(await p.evaluate(()=>ui.cheers.complete))
      assert.ok(await p.evaluate(()=>+getComputedStyle(document.querySelector('.cheerFist')).opacity>.5))
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>document.querySelector('.loading').getAnimations({subtree:true}).length===0)
      const sizes=touch?[[568,320],[740,320],[320,568],[390,844],[844,390],[768,1024]]:[[1280,720],[1024,768],[800,450],[1440,620]]
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height})
        if(capture)await p.screenshot({path:capture+'cheer'+width+'.jpg'})
        const info=await p.evaluate(()=>{
          const bounds=selector=>document.querySelector(selector).getBoundingClientRect()
          const area=bounds('.versus'),back=bounds('.loading header button')
          const rows=[...document.querySelectorAll('.cheerFaces img')].map(img=>img.getBoundingClientRect())
          const button=bounds('.cheerButton')
          return {
            above:button.top>=area.top-1&&button.bottom<=area.bottom+1,
            touchable:button.height>=31&&button.width>=40,
            clear:rows.every(r=>r.left>=0&&r.top>=0&&r.right<innerWidth&&
              (r.right<=back.left||r.top>=back.bottom)&&
              (r.bottom<=area.top||r.right<=bounds('.loadingHint').left)),
            fits:[...document.querySelectorAll('.loadingHint,.cheerAction')].every(n=>n.scrollWidth<=n.clientWidth+1&&n.scrollHeight<=n.clientHeight+1)
          }
        })
        assert.ok(Object.values(info).every(Boolean),JSON.stringify({width,info}))
      }
      await p.evaluate(()=>{mount('eco');ui.cheers.progress(96)})
      assert.equal(await p.textContent('.cheerAction output'),'4 / 5')
      assert.equal(await p.evaluate(()=>ui.cheers.complete),false)
      await p.evaluate(()=>{controller.abort();ui.cheers.progress(100)})
      await p.keyboard.press('j')
      assert.equal(await p.textContent('.cheerAction output'),'4 / 5')
      await p.evaluate(()=>mount('eco',true))
      assert.equal(await p.locator('.cheerButton').count(),0)
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
