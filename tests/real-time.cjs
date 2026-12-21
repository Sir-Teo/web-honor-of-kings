// Compare the live renderer and match clock. Keep actual bots, replay capture,
// asset loading and input processing enabled. Run on an otherwise idle host.
const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[740,320,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      const press=s=>hasTouch?page.tap(s):page.click(s)
      page.setDefaultTimeout(15000)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          window.game=this
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await page.waitForFunction(()=>window.game?.time>.5)
      if(hasTouch){
        const session=await page.context().newCDPSession(page)
        const r=await page.locator('#stick').boundingBox()
        const x=r.x+r.width/2,y=r.y+r.height/2
        const touch=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:[{x,y,id:1}]})
        await touch('touchStart',x,y)
        await touch('touchMove',x+36,y-25)
      }else{
        await page.keyboard.down('w')
        await page.keyboard.down('d')
      }
      await page.waitForFunction(()=>game.player.runDistance>1)
      const sample=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(start=>{
        const p=game.player,initial=game.time,from=p.runDistance
        const speed=game.walkSpeed(p)
        let frames=0
        function measure(now){
          frames++
          if(now-start<5000)return requestAnimationFrame(measure)
          const wall=(now-start)/1000,sim=game.time-initial
          resolve({hero:p.hero.name,wall,sim,frames,speed,travel:p.runDistance-from})
        }
        requestAnimationFrame(measure)
      })))
      console.log(width,height,JSON.stringify(sample))
      assert.ok(Math.abs(sample.travel-sample.speed*sample.sim)<.01,'walking disagrees with movement stats')
      assert.ok(Math.abs(sample.sim-sample.wall)<.1,'match clock drifted by at least 100 ms')
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
