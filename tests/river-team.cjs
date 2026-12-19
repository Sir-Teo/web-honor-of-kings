const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(7500)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {organizeRiver}=await import('./river-team.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=265
          const b=this.bosses[0],j=this.heroes.find(u=>!u.team&&u.hero.lane==='Jungle')
          Object.assign(j,{x:b.x+5,y:b.y,camp:b})
          b.hp=b.max-3500
          this.bosses[1].hp=9000
          this.sprite.hp=this.sprite.max
          this.falcon.hp=this.falcon.max
          this.wave=this.time+21
          organizeRiver(this)
        }
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(this.canvas.id==='mini'&&img.src?.includes('signal-attack.png'))window.ping=true
          return draw.call(this,img,...args)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.ping&&document.querySelector('#status span')?.textContent.includes('Attack Overlord'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/team'+width+'.jpg'})
      if(hasTouch)await press('#expandMap')
      else await p.keyboard.press('m')
      await press('[data-call="retreat"]')
      await press('#signalMap canvas')
      await p.waitForFunction(()=>document.querySelector('#status span').textContent==='Retreat!')
      assert.equal(await p.evaluate(()=>game.call.type),'retreat')
      await press('#score')
      await press('[data-panel="2"]')
      assert.equal(await p.locator('[data-rally]:disabled').count(),2)
      await press('#resume')
      await p.evaluate(()=>game.time+=2)
      await press('#score')
      await press('[data-panel="2"]')
      assert.equal(await p.locator('.pit-health:not(.unseen)').count(),1)
      assert.equal(await p.locator('.pit-health:not(.unseen)').textContent(),'12,500 HP')
      assert.deepEqual(await p.locator('.pit-health.unseen').allTextContents(),Array(3).fill('Out of sight'))
      assert.equal(await p.locator('[data-rally=falcon],[data-rally=sprite]').count(),0)
      assert.ok(await p.locator('.report').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/rally'+width+'.jpg'})
      await press('[data-rally="0"]')
      await p.waitForFunction(()=>game.call?.objective===game.bosses[0]&&!document.querySelector('dialog[open]'))
      assert.equal(await p.evaluate(()=>game.call.label),'Attack Overlord')
      await p.evaluate(()=>{
        game.time=588
        for(const b of game.bosses){b.hp=0;b.deadUntil=721}
      })
      await press('#score')
      await press('[data-panel="2"]')
      assert.match(await p.textContent('.river-report'),/Shadow OverlordSpawns in 00:12/)
      assert.equal(await p.textContent('[data-rally="0"]'),'Assemble')
      assert.ok(await p.locator('.report').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await press('[data-rally="0"]')
      await p.waitForFunction(()=>game.call?.spawnAt===600&&!document.querySelector('dialog[open]'))
      assert.equal(await p.evaluate(()=>game.call.label),'Assemble · Shadow Overlord in 12s')
      await p.evaluate(()=>{
        game.time=595
        Object.assign(game.player,game.falcon.spawn)
        game.falcon.hp=1234
      })
      await press('#score')
      await press('[data-panel="2"]')
      assert.equal(await p.textContent('[data-pit=falcon] .pit-health'),'1,234 HP')
      await press('[data-rally=falcon]')
      await p.waitForFunction(()=>game.call.objective===game.falcon&&!document.querySelector('dialog[open]'))
      await p.evaluate(()=>{
        game.time=597
        game.sprite.hp=0
        game.sprite.deadUntil=599
        game.portal.open=true
      })
      await press('#score')
      await press('[data-panel="2"]')
      assert.equal(await p.textContent('[data-rally=sprite]'),'Assemble')
      assert.ok(await p.locator('.report').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await press('[data-rally=sprite]')
      await p.waitForFunction(()=>game.call.spawnAt===599&&!document.querySelector('dialog[open]'))
      assert.deepEqual(errors,[])
      console.log(width,height,'Allied objective signal and player override OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
