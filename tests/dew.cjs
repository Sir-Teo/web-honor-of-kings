const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[844,390,true],[1280,720,false],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(10000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      const first=p.locator('.skills button').first()
      assert.equal(await first.getAttribute('aria-keyshortcuts'),'Q')
      assert.equal(await first.evaluate(el=>getComputedStyle(el,'::after').content),hasTouch?'none':'"Q"')
      const icon=await first.locator('img').getAttribute('src')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            this.time=61;this.bot=()=>{};this.wave=Infinity
            const d=this.dew[1]
            Object.assign(this.player,{x:d.x-3,y:d.y+3,hp:1800})
            window.game=this
          }
          if(!window.hold)tick.call(this,dt)
          if(this.player.dewUntil>this.time)window.hold=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      assert.equal(await p.getAttribute('.spell.s0 img','src'),icon)
      assert.equal(await p.locator('.spell.s1 small').isVisible(),!hasTouch)
      const audio=p.waitForResponse(r=>r.url().endsWith('tower-heal.wav'))
      await p.evaluate(()=>{
        const d=game.dew[1]
        Object.assign(game.player,{x:d.x,y:d.y})
      })
      assert.equal((await audio).status(),200)
      await p.waitForFunction(()=>document.querySelector('#status span').textContent==='Healing Dew')
      const {now,ready,hp}=await p.evaluate(()=>({now:game.time,ready:game.dew[1].ready,hp:game.player.hp}))
      assert.equal(ready,(Math.round(now*30)+75*30)/30)
      assert.ok(hp>2000)
      await p.waitForSelector('#buffs .dew')
      assert.equal(await p.textContent('#buffs .dew'),'Dew 5s')
      if(hasTouch)await press('#score')
      else await p.keyboard.press('Tab')
      await p.waitForSelector('.results')
      if(hasTouch)await press('[data-panel="2"]')
      else await p.keyboard.press('3')
      const table=p.locator('.structure-report')
      await table.scrollIntoViewIfNeeded()
      assert.deepEqual(await table.locator('.dew').allTextContents(),['Dew ready','Dew 75s','Dew ready'])
      assert.equal(await table.locator('td:last-child .dew').count(),0)
      assert.ok(await table.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/dew-report'+width+'.jpg'})
      await press('#resume')
      await p.evaluate(async()=>{
        const {purchase,indexOf}=await import('./equipment.js')
        const a=game.heroes[1],d=game.dew[1]
        game.time=d.ready
        Object.assign(a,{x:d.x,y:d.y,hp:1000,gold:1000})
        purchase(a,indexOf(1701))
        game.player.x=d.x-3
        game.collectDew()
        game.time+=1
      })
      await p.waitForFunction(()=>document.querySelector('#buffs .dew')?.textContent==='Shared 4s')
      assert.equal(await p.textContent('#status span'),'Shared Healing Dew')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/dew-shared'+width+'.jpg'})
      await p.evaluate(()=>game.time+=4)
      await p.waitForSelector('#buffs .dew',{state:'detached'})
      assert.deepEqual(errors,[])
      console.log(width,height,'skill labels, pickup audio, shared healing and allied timers OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
