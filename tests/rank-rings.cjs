const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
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
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await page.waitForSelector('#score b')
      async function verify(ranks){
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
          assert.equal(data[i][3],'Rank '+n+' of '+limit)
        }
      }
      await verify([1,0,0])
      assert.equal(await page.locator('.spell.locked').count(),2)
      assert.match(await page.locator('.spell.s2 span').evaluate(el=>getComputedStyle(el).backgroundImage),/skill-locked/)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/lock-'+width+'.jpg'})
      if(hasTouch)await press('.spell.s0')
      else await page.keyboard.press('q')
      await page.waitForSelector('.spell.s0.recharging')
      await page.evaluate(()=>game.player.xp=10000)
      await page.waitForFunction(()=>game.player.level===15)
      await page.waitForSelector('.upgrade.suggested')
      assert.equal(await page.locator('.spell.locked').count(),0)
      const art=await page.locator('.upgrade').evaluateAll(bs=>bs.map(b=>getComputedStyle(b).backgroundImage))
      assert.equal(art.filter(url=>url.includes('skill-suggest')).length,1)
      assert.equal(art.filter(url=>url.includes('skill-learn')).length,2)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/upgrade-'+width+'.jpg'})
      for(const i of [2,1,0]){
        if(hasTouch)await press('.upgrade.s'+i)
        else await page.keyboard.press(String(i+1))
      }
      await verify([2,1,1])
      assert.ok(await page.isVisible('.spell.s0.recharging'))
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
