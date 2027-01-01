const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(9000)
      const press=selector=>hasTouch?page.tap(selector):page.click(selector)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      // A jump to the late fight can outrun the background downloads.
      // Keep the dragon visible and selectable even with its rig stalled.
      let release
      const wait=new Promise(resolve=>release=resolve)
      await page.route('**/assets/storm.json',async route=>{
        await wait
        await route.continue()
      })
      await page.evaluate(async()=>{
        const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage
        ctx.drawImage=function(image,...args){
          if(image.src?.endsWith('/notify-storm.png'))window.dragonMarker=true
          return draw.call(this,image,...args)
        }
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            this.bot=()=>{}
            this.time=1199.5
            this.wave=Infinity
            this.sample=list=>list[innerWidth<500?1:0]
            Object.assign(this.player,this.pits[innerWidth<500?1:0])
            window.game=this
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      try{
        await page.waitForFunction(()=>window.game?.storm.hp>0&&window.dragonMarker)
      }finally{release()}
      await page.waitForResponse('**/assets/storm-idle.json')
      await press('#score')
      await press('[data-panel="2"]')
      const card=page.locator('.river-report article:not([data-pit=falcon])')
      assert.match(await page.textContent('[data-pit=falcon]'),/Fire FalconAlive/)
      assert.equal(await card.count(),1)
      assert.match(await card.textContent(),hasTouch?/Lower riverTempest DragonAlive/:/Upper riverTempest DragonAlive/)
      assert.equal(await card.locator('small img').getAttribute('src'),'assets/map-storm.png')
      await press('[data-boss-guide="0"]')
      const guide=page.locator('#pit-guide-0')
      assert.match(await guide.innerText(),/Windup 0\.87s · Cooldown 12s/)
      assert.match(await guide.innerText(),/Windup 1\.1s · Cooldown 10s/)
      const span=(await guide.boundingBox()).width
      for(const objective of [card,page.locator('.river-report article[data-pit=falcon]')])
        assert.ok(Math.abs((await objective.boundingBox()).width-span)<=1)
      await press('[data-boss-guide="0"]')
      await press('#resume')
      await page.evaluate(()=>{
        const g=window.game
        g.hurt(g.player,g.storm,g.storm.max,false,true)
        g.spawnWave()
        const v=g.units.find(u=>u.tempest)
        Object.assign(v,{x:g.player.x+3,y:g.player.y})
        const tower=g.defenses.find(d=>d.team===1&&d.tier===3)
        g.landShot({u:v,v:tower,damage:100,laneType:'tempestHeavy',release:g.time})
        g.hurt(g.heroes[5],g.heroes[1],200,false,true)
        g.add(1,'minion',{x:v.x+2,y:v.y},1000,0,0).skin='warrior1'
      })
      await page.waitForSelector('#buffs .stormUntil')
      await press('#score')
      await press('[data-panel="2"]')
      assert.match(await card.textContent(),/Either pitTempest DragonSpawns in/)
      assert.equal(await card.locator('small img').getAttribute('src'),'assets/map-storm-down.png')
      assert.match(await page.textContent('.timeline'),/Tempest Dragon/)
      assert.match(await page.textContent('.river-clock'),/Storm Awakening.*\s+2 Tempest Vanguard waves left · First lightning strike disables each tower for 3\.2s/)
      assert.equal(await page.locator('.awakening-report tbody tr').count(),5)
      assert.match(await page.textContent('.awakening-report'),/Refill in/)
      assert.match(await page.textContent('.structure-report .disruption'),/Disabled/)
      assert.ok(await page.locator('.awakening-report').evaluate(el=>el.scrollWidth<=el.parentElement.clientWidth))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/drake-team'+width+'.jpg'})
      assert.deepEqual(errors,[])
      await page.close()
      console.log(width,height,'Dragon spawn, claim, Tempest wave and objective timers OK')
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
