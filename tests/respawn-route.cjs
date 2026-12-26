const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

// Freeze the clock to probe both sides of the same respawn boundary.
// Input, route painting and the transition back to movement are live.
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[844,390,true],[320,568,true],[1280,720,false]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      const press=s=>touch?page.tap(s):page.click(s)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          const g=window.game=this
          g.time=240
          g.bot=g.defend=()=>{}
          g.wave=Infinity
          Object.assign(g.player,{x:50,y:50})
          g.hurt(g.heroes[5],g.player,1e6)
          window.revive=()=>{
            g.time=g.player.deadUntil-1/30
            tick.call(g,1/30)
          }
        }
      })
      await press('.confirm button')
      const map=page.locator('#signalMap canvas')
      const hint=page.locator('#signalMap small')
      const open=async()=>{
        await press('#spawnRoute')
        await map.waitFor()
        assert.equal(await page.getAttribute('[data-route=avoid]','aria-pressed'),'true')
      }
      await open()
      assert.equal(await page.innerText('[data-map-tab=route] time'),'20s')
      const close=await page.locator('#signalMap header button').boundingBox()
      const avoid=await page.locator('[data-route=avoid]').boundingBox()
      assert.ok(avoid.x+avoid.width<close.x)
      assert.match(await hint.innerText(),/on respawn/)
      const r=await map.boundingBox()
      const point=(x,y)=>({x:r.x+r.width*x/100,y:r.y+r.height*y/100,id:1})
      const tap=async({x,y})=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y)
      await press('[data-route=queue]')
      // Even the longer Attack-move label and two arrival times must not
      // move the destination under the next finger.
      if(width===320)await press('[data-route=attack]')
      await tap(point(28,48))
      await press('[data-route=attack]')
      await tap(point(72,52))
      await page.waitForFunction(()=>game.input.respawnRoute?.queue.length===1)
      assert.match(await hint.innerText(),/Arrive in ~\d+s · 1 queued · ~\d+s total/)
      assert.deepEqual(await map.boundingBox(),r)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/route-return-'+width+'.png'})
      assert.ok(await page.evaluate(()=>!game.input.order&&!game.player.hp&&game.input.respawnRoute.queue[0].attackMove))
      if(touch)await press('[data-route=undo]')
      else await page.keyboard.press('Backspace')
      assert.equal(await page.evaluate(()=>game.input.respawnRoute.queue.length),0)
      await press('[data-route=done]')
      await page.waitForSelector('#spawnRoute.planned')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/planned-'+width+'.jpg'})
      await open()
      if(touch){
        await press('[data-route=stop]')
        await press('[data-route=done]')
      }else await page.keyboard.press('x')
      assert.ok(await page.evaluate(()=>!game.input.respawnRoute))
      await open()
      await tap(point(50,50))
      await map.waitFor({state:'hidden'})
      await open()
      if(process.env.CAPTURE)await page.screenshot({path:'.work/respawn-'+width+'.jpg'})
      const pos=point(28,48),event=touch&&await sendTouch(page)
      if(touch)await event('touchStart',pos)
      else{
        await page.mouse.move(pos.x,pos.y)
        await page.mouse.down()
      }
      await page.evaluate(()=>revive())
      await map.waitFor({state:'hidden'})
      if(touch)await event('touchEnd')
      else await page.mouse.up()
      await page.waitForSelector('#spawnRoute',{state:'hidden'})
      assert.ok(await page.evaluate(()=>{
        const {input,player}=game
        return !input.respawnRoute&&player.hp&&player.x>player.spawn.x&&Math.abs(input.order.goal.x-50)<1
      }))
      assert.deepEqual(errors,[])
      console.log(width,height,'respawn map, queue, cancellation and lift after spawn passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
