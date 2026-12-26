const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(9000)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const press=s=>hasTouch?page.tap(s):page.click(s)
      await press('#play')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          window.game=this
          this.settings.auto=false
          // Keep the active cooldown fixed while the browser resizes and
          // checks hover panels. The real cast and level-ups happen first.
          if(this.player.level<15)tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await page.waitForSelector('#score b')
      async function verify(ranks,access=[]){
        await page.waitForFunction(ranks=>ranks.every((n,i)=>
          document.querySelector('.spell.s'+i+' i').dataset.rank===String(n)),ranks)
        const data=await page.locator('.spell i').evaluateAll(rings=>rings.map(ring=>{
          const gold=getComputedStyle(ring,'::after')
          return [gold.backgroundImage,gold.maskImage,gold.getPropertyValue('--learned'),ring.parentNode.ariaDescription]
        }))
        for(const [i,n] of ranks.entries()){
          const limit=i===2?3:6
          assert.ok(data[i][0].includes('skill-rank-'+limit+'.png'))
          assert.match(data[i][1],/conic-gradient/)
          assert.equal(data[i][2],(360/limit*n)+'deg')
          assert.equal(data[i][3],'Rank '+n+' of '+limit+(access[i]?' · '+access[i]:''))
        }
      }
      await verify([0,1,0],['Learn at Lv. 2',null,'Learn at Lv. 4'])
      if(!hasTouch){
        await page.hover('.spell.s1')
        await page.waitForSelector('#skillTip')
        assert.match(await page.textContent('#skillTip'),/Rank 1 .*cooldown.*Ready/s)
        assert.match(await page.textContent('#skillTip'),/Hold E to aim/)
        assert.equal(await page.evaluate(()=>!!game.input.preview),false)
        await page.keyboard.down('e')
        await page.waitForSelector('#skillTip',{state:'hidden'})
        await page.keyboard.press('Escape')
        await page.keyboard.up('e')
        await page.mouse.move(500,300)
      }
      assert.equal(await page.locator('.spell.locked').count(),2)
      assert.match(await page.locator('.spell.s2 span').evaluate(el=>getComputedStyle(el).backgroundImage),/skill-locked/)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/lock-'+width+'.jpg'})
      if(hasTouch)await press('.spell.s1')
      else await page.keyboard.press('e')
      await page.waitForSelector('.spell.s1.recharging')
      await page.evaluate(async()=>{
        const {xpNeeded,maxLevel}=await import('./skill-order.js')
        for(let i=game.player.level;i<maxLevel;i++)game.player.xp+=xpNeeded(i)
      })
      await page.waitForFunction(()=>game.player.level===15)
      await page.waitForSelector('.upgrade.suggested')
      assert.equal(await page.locator('.spell.locked').count(),0)
      const art=await page.locator('.upgrade').evaluateAll(bs=>bs.map(b=>getComputedStyle(b).backgroundImage))
      assert.equal(art.filter(url=>url.includes('skill-suggest')).length,1)
      assert.equal(art.filter(url=>url.includes('skill-learn')).length,2)
      if(!hasTouch){
        for(const [w,h] of [[1280,720],[360,720],[640,320],[1024,768]]){
          await page.setViewportSize({width:w,height:h})
          await page.hover('.upgrade.s1')
          await page.waitForSelector('#skillTip')
          assert.match(await page.textContent('#skillTip strong'),/Upgrade \[2\] .*Rank 2/)
          const box=await page.locator('#skillTip').boundingBox()
          const button=await page.locator('.upgrade.s1').boundingBox()
          assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=w&&box.y+box.height<=button.y,JSON.stringify({box,button,w,h}))
          if(process.env.CAPTURE)await page.screenshot({path:'.work/skill-hover-'+w+'.jpg'})
          await page.mouse.move(0,0)
        }
        await page.setViewportSize({width,height})
        await verify([0,1,0],['Available to learn',null,'Available to learn'])
      }else assert.equal(await page.isVisible('#skillTip'),false)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/upgrade-'+width+'.jpg'})
      for(const i of [2,1,0]){
        if(hasTouch)await press('.upgrade.s'+i)
        else await page.keyboard.press(String(i+1))
      }
      await verify([1,2,1])
      assert.ok(await page.isVisible('.spell.s1.recharging'))
      await page.evaluate(()=>game.autoUpgrade(game.player))
      await verify([6,6,3])
      assert.equal(await page.locator('.upgrade:visible').count(),0)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/ranks-'+width+'.jpg'})
      assert.deepEqual(errors,[])
      console.log(width,height,'locked, partial and full skill ranks with active cooldown passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
