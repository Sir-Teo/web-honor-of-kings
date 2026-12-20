const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,mode,skip,reduced] of [
      [1280,720,'full',false,false],[740,320,'brief',false,false],
      [320,568,'off',false,false],[390,844,'full',true,false],[844,390,'full',false,true]
    ]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      assert.equal(await p.inputValue('[name=mvpPlayback]'),'full')
      await p.selectOption('[name=mvpPlayback]',mode)
      await press('.settings .gold')
      await p.reload()
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.g=this;tick.call(this,dt)}
        window.shows=[]
        new MutationObserver(changes=>{
          for(const c of changes)for(const el of c.addedNodes)
            if(el.classList?.contains('mvpView'))shows.push(performance.now())
        }).observe(document.body,{childList:true})
      })
      await press('#play')
      await press('.roster button:has-text("Angela")')
      await press('.confirm button')
      await p.waitForFunction(()=>window.g?.time>0)
      assert.equal(await p.evaluate(()=>g.settings.mvpPlayback),mode)
      await p.evaluate(()=>{
        const p=g.player
        g.hurt(p,g.heroes[5],1e6)
        for(const d of g.defenses.filter(d=>d.team===1&&d.lane===1).reverse())g.hurt(p,d,1e6)
        g.hurt(p,g.bases[1],1e6)
      })
      const automatic=!skip&&!reduced&&mode!=='off'
      if(skip)await press('#skipEnding')
      if(automatic){
        await p.waitForSelector('.mvpCrest canvas')
        assert.equal(await p.textContent('.mvpIdentity h2'),'Angela')
        assert.equal(await p.locator('.results').count(),0)
        if(mode==='full')await p.keyboard.press('Enter')
      }
      await p.waitForSelector('#lobby')
      assert.equal(await p.locator('.mvpView').count(),0)
      assert.equal(await p.evaluate(()=>shows.length),automatic?1:0)
      if(mode==='brief')assert.ok(await p.evaluate(()=>performance.now()-shows[0]<3500))
      await press('[data-panel="1"]')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/mvp-report'+width+'.jpg'})
      assert.ok(await p.evaluate(()=>{
        const button=document.querySelector('.reportMvp').getBoundingClientRect()
        const score=document.querySelector('.results>header strong:last-of-type').getBoundingClientRect()
        return button.left>score.right&&button.top>=0&&button.right<=innerWidth
      }))
      if(touch)await press('.reportMvp')
      else await p.keyboard.press('v')
      await p.waitForSelector('.mvpScene canvas')
      assert.equal(await p.textContent('.mvpIdentity h2'),'Angela')
      if(touch)await press('.mvpNext')
      else await p.keyboard.press('Escape')
      assert.ok(await p.isVisible('.metric-tabs'))
      await press('#lobby')
      await press('#history')
      await press('.matchRow')
      await press('.you .mvp')
      if(touch)await press('.watchMvp')
      else await p.keyboard.press('v')
      await p.waitForSelector('.mvpCrest canvas')
      assert.equal(await p.textContent('.mvpIdentity h2'),'Angela')
      assert.match(await p.textContent('.mvpIdentity small'),/Victory/)
      assert.deepEqual(await p.locator('.mvpKda span').allTextContents(),['1','0','0'])
      await press('.swapMvp')
      assert.match(await p.textContent('.mvpIdentity small'),/Defeat/)
      await press('.mvpNext')
      assert.ok(await p.isVisible('.matchAwards'))
      await press('.heroReport [aria-label="Close hero report"]')
      await press('#backHistory')
      assert.equal(await p.locator('.matchRow').count(),1)
      assert.deepEqual(errors,[])
      console.log(width,mode,skip?'skip':reduced?'reduced':'normal','crystal, result, saved MVP and back passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
