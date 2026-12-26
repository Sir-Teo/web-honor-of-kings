const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    for(const [width,height,mode] of [[320,568,'fixed'],[740,320,'follow'],[844,390,'visual']]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const touch=await sendTouch(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#play')
      // Advance exactly the requested ticks between contacts.
      await p.evaluate(async mode=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          const g=window.game=this
          g.settings.stickMode=mode
          g.bot=g.defend=()=>{}
          g.wave=Infinity
          window.step=(n=1)=>{for(let i=0;i<n;i++)tick.call(g,1/30)}
          step()
        }
      },mode)
      await p.tap('.confirm button')
      await p.waitForFunction(()=>!!window.game)
      const stop=p.locator('#routeStop')
      assert.ok(!await stop.isVisible())
      await p.tap('#expandMap')
      await p.tap('[data-map-tab=route]')
      await p.tap('[data-route=queue]')
      const map=await p.locator('#signalMap canvas').boundingBox()
      const point=(x,y)=>p.touchscreen.tap(map.x+map.width*x/100,map.y+map.height*y/100)
      await point(50,50)
      await p.tap('[data-route=attack]')
      await point(72,52)
      await p.tap('[data-route=done]')
      await stop.waitFor()
      const stick=await p.locator('#stick').boundingBox(),box=await stop.boundingBox()
      const center={x:stick.x+stick.width/2,y:stick.y+stick.height/2,id:1}
      assert.ok(box.width>=44&&Math.abs(box.height-box.width)<1,JSON.stringify(box))
      assert.ok(Math.abs(box.x+box.width/2-center.x)<1&&Math.abs(box.y+box.height/2-center.y)<1)
      const expected=()=>p.evaluate(async()=>{
        const {travelSeconds}=await import('./map-route.js')
        return '~'+Math.ceil(travelSeconds(game,null,true))+'s'
      })
      const eta=stop.locator('time')
      const start=await expected()
      assert.equal(await eta.innerText(),start)
      assert.equal(await p.evaluate(()=>game.input.order.queue.length),1)
      await p.evaluate(()=>step(60))
      const later=await expected()
      assert.notEqual(later,start)
      await p.waitForFunction(t=>document.querySelector('#routeStop time').textContent===t,later)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/route-stop-'+width+'.png'})
      await touch('touchStart',center)
      await touch('touchCancel')
      assert.equal(await p.evaluate(()=>game.input.order.queue.length),1)
      // A small drift accepts the tap without adding even a single movement tick.
      await touch('touchStart',center)
      await touch('touchMove',{...center,x:center.x+3})
      await touch('touchEnd')
      await stop.waitFor({state:'hidden'})
      assert.ok(await p.evaluate(()=>{
        const {x,y}=game.player
        step(10)
        return !game.input.order&&game.input.autoStopped&&game.player.x===x&&game.player.y===y
      }))
      // A new command replaces the pressed route while the finger is down.
      await p.evaluate(()=>game.order({x:50,y:50},null,false,true))
      await p.waitForSelector('#routeStop.attackMove')
      await touch('touchStart',center)
      await p.evaluate(()=>{game.order({x:28,y:48});window.fresh=game.input.order})
      await touch('touchEnd')
      assert.ok(await p.evaluate(()=>fresh&&fresh===game.input.order))
      await p.waitForSelector('#routeStop:not(.attackMove)')
      if(mode==='fixed'){
        // Replace the order after hit testing but before the press bubbles
        // to the stick. No paint can refresh Stop between those handlers.
        await stop.evaluate(button=>button.addEventListener('pointerdown',()=>{
          game.order({x:50,y:50},null,false,true)
          window.replacement=game.input.order
        },{once:true}))
        await touch('touchStart',{...center,x:center.x+14})
        assert.ok(await p.evaluate(()=>{
          step()
          return window.replacement?.attackMove&&game.input.order===replacement
        }),'an off-center tap on the old Stop must not steer')
        await touch('touchEnd')
        assert.ok(await p.evaluate(()=>game.input.order===replacement))
        await p.waitForSelector('#routeStop.attackMove')
      }
      await touch('touchStart',center)
      await touch('touchMove',{...center,x:center.x+32})
      await p.waitForSelector('#stick.steering')
      assert.ok(!await stop.isVisible())
      assert.ok(await p.evaluate(()=>{
        const {x}=game.player
        step(3)
        return !game.input.order&&game.player.x>x
      }))
      await touch('touchEnd')
      await stop.waitFor({state:'hidden'})
      // A bend or queued leg is still the same journey. The stop control
      // follows the new leg and disappears on natural arrival.
      await p.evaluate(()=>{
        const {x,y}=game.player
        game.order({x:x+.5,y})
        game.order({x:x+2,y},null,true,true)
      })
      await p.waitForSelector('#routeStop:not(.attackMove)')
      await p.evaluate(()=>step(5))
      await p.waitForSelector('#routeStop.attackMove')
      await stop.tap()
      assert.equal(await p.evaluate(()=>game.input.order),null)
      await p.evaluate(()=>{
        const {x,y}=game.player
        game.order({x:x+.5,y})
      })
      await stop.waitFor()
      await p.evaluate(()=>step(15))
      await stop.waitFor({state:'hidden'})
      assert.deepEqual(errors,[])
      console.log(width,height,mode,'ETA, tap, cancel, replacement and steering passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
