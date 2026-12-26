const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    for(const [width,height,dead] of [[740,320,false],[320,568,true]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      const touch=await sendTouch(page)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.tap('#play')
      // Hold the simulation still so a leg never finishes between taps.
      await page.evaluate(async dead=>{
        const {Match}=await import('./game.js')
        const {routeOrder}=await import('./respawn.js')
        Match.prototype.tick=function(){
          if(window.game)return
          const g=window.game=this
          g.time=240
          if(dead)g.hurt(g.heroes[5],g.player,1e6)
          window.order=()=>routeOrder(g)
        }
      },dead)
      await page.tap('.confirm button')
      await page.waitForFunction(()=>!!window.game)
      if(dead)await page.tap('#spawnRoute')
      else{
        await page.tap('#expandMap')
        await page.tap('[data-map-tab=route]')
      }
      await page.tap('[data-route=queue]')
      const control=async key=>{
        const b=await page.locator('[data-route='+key+']').boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id:1}
      }
      const map=await page.locator('#signalMap canvas').boundingBox()
      const point=(x,y)=>({x:map.x+x*map.width/100,y:map.y+y*map.height/100,id:2})
      const other=async(held,second)=>{
        await touch('touchStart',held,second)
        await touch('touchEnd',second)
      }
      const queue=()=>page.evaluate(()=>order()?.queue.length)
      const undo=await control('undo'),stop=await control('stop')
      const a=point(28,48),b=point(72,52),c=point(50,50)
      await page.touchscreen.tap(a.x,a.y)
      await page.touchscreen.tap(b.x,b.y)
      assert.equal(await queue(),1)
      // Undo was pressed on B. A later addition must not inherit the press.
      await touch('touchStart',undo)
      await other(undo,c)
      assert.equal(await queue(),2)
      await touch('touchEnd')
      assert.equal(await queue(),2,'older Undo removed a newer stop')
      await page.tap('[data-route=undo]')
      assert.equal(await queue(),1)
      // A second finger stops the old order and starts a new journey.
      await touch('touchStart',stop)
      await other(stop,{...stop,x:stop.x+6,id:2})
      assert.equal(await queue(),undefined)
      await other(stop,c)
      assert.equal(await queue(),0)
      await touch('touchEnd')
      assert.equal(await queue(),0,'older Stop canceled a replacement route')
      await page.tap('[data-route=stop]')
      assert.equal(await queue(),undefined)
      assert.deepEqual(errors,[])
      console.log(width,height,dead?'respawn':'live','older Undo and Stop did not change later orders')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
