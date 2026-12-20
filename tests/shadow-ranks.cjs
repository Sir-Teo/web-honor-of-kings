const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:'no-preference'})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(10000)
      const press=s=>hasTouch?page.tap(s):page.click(s)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Gao")')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(window.game)return
          this.settings.auto=false
          tick.call(this,dt)
          window.game=this
        }
      })
      await press('.confirm button')
      await page.waitForFunction(()=>window.game)
      const shadow=page.locator('#shadow')
      const rank=async n=>{
        await page.waitForFunction(n=>document.querySelector('#shadow i')?.dataset.rank===String(n),n)
        const layers=await shadow.evaluate(b=>{
          const ring=b.querySelector('i')
          return [getComputedStyle(ring).backgroundImage,getComputedStyle(ring,'::after').backgroundImage,
            getComputedStyle(ring).getPropertyValue('--learned'),b.ariaDescription,b.querySelector('small').textContent]
        })
        assert.match(layers[0],/skill-track-4\.png/)
        assert.match(layers[1],/skill-rank-4\.png/)
        assert.deepEqual(layers.slice(2),[n*90+'deg','Rank '+n+' of 4','T'])
      }
      await rank(1)
      assert.equal(await shadow.locator('small').isVisible(),!hasTouch)
      assert.equal(await page.locator('.upgrade').count(),3)
      const cast=()=>hasTouch?press('#shadow'):page.keyboard.press('t')
      await cast()
      await page.waitForSelector('#shadow.recharging i em',{state:'attached'})
      await page.evaluate(()=>{
        Object.assign(game.player,{level:15,points:3,ranks:[6,6,0]})
        game.time+=.1
      })
      await page.waitForSelector('.upgrade.s2')
      for(let n=2;n<=4;n++){
        if(n===4)await page.emulateMedia({reducedMotion:'reduce'})
        if(hasTouch)await press('.upgrade.s2')
        else await page.keyboard.press('3')
        await rank(n)
        await page.evaluate(()=>game.time+=.65)
        const cue=shadow.locator('.skillUpgrade')
        if(n===4)await cue.waitFor({state:'detached'})
        else await cue.waitFor()
        assert.equal(await page.evaluate(()=>game.player.shadowDuration),24)
        await page.evaluate(()=>game.time+=2)
        await cue.waitFor({state:'detached'})
      }
      await page.evaluate(()=>game.time=game.player.shadowReady-12)
      await page.waitForFunction(()=>document.querySelector('#shadow span').textContent==='12')
      const [mask,pointer,turn]=await shadow.evaluate(b=>[
        getComputedStyle(b,'::before').backgroundImage,getComputedStyle(b,'::after').backgroundImage,
        parseFloat(b.style.getPropertyValue('--sweep'))])
      assert.match(mask,/skill-cooldown\.png/)
      assert.match(pointer,/skill-pointer\.png/)
      assert.equal(turn,.5)
      if(process.env.CAPTURE)await page.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'shadow-rank'+width+'.jpg'})
      await page.evaluate(()=>game.time=game.player.shadowReady)
      await page.waitForFunction(()=>!document.querySelector('#shadow.recharging')&&!document.querySelector('#shadow span').textContent)
      await cast()
      await page.waitForFunction(()=>document.querySelector('#shadow span').textContent==='18')
      assert.equal(await page.evaluate(()=>game.player.shadowDuration),18)
      assert.equal(await shadow.locator('i em').count(),0)
      await rank(4)
      assert.deepEqual(errors,[])
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
