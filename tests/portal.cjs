const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[740,320,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(10000)
      const press=s=>hasTouch?page.tap(s):page.click(s)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('#commonPick')
      await press('[data-common="smite"]')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.time=60
            this.bot=()=>{}
            this.wave=Infinity
            Object.assign(this.player,{x:12,y:14})
            tick.call(this,dt)
            this.sprite.hp=1400
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await page.waitForSelector('#score b')
      if(hasTouch)await press('#common')
      else await page.keyboard.press('g')
      await page.waitForSelector('#portal')
      await press('#score')
      await press('[data-panel="2"]')
      assert.match(await page.textContent('.river-report'),/Portal open/)
      assert.match(await page.textContent('.river-report'),/Fire Falcon/)
      await press('#resume')
      if(hasTouch)await press('#portal')
      else await page.keyboard.press('p')
      await page.waitForSelector('#portalMap canvas')
      await page.waitForTimeout(180)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/map'+width+'.jpg'})
      const box=await page.locator('#portalMap canvas').boundingBox()
      const x=box.x+box.width*.47,y=box.y+box.height*.95
      if(hasTouch)await page.touchscreen.tap(x,y)
      else await page.mouse.click(x,y)
      await page.waitForFunction(()=>game.portal.channel?.v.kind==='tower')
      await page.waitForFunction(()=>game.portal.ready>game.time)
      assert.deepEqual(await page.evaluate(()=>[game.player.x,game.player.y]),[47,95])
      assert.deepEqual(errors,[])
      console.log(width,height,'Smite, portal map and allied tower arrival OK')
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
