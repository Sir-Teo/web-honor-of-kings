// Drive just the resolution controller with synthetic slow and fast draws.
// Pointer capture, combat, rendering and the HUD use real browser time.
const launch=require('./launch-browser.cjs')
const holdControl=require('./hold-joystick.cjs')
const assert=require('node:assert/strict')

async function run(canvas){
  const browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:3,isMobile:true,hasTouch:true})
    page.setDefaultTimeout(15000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    if(canvas){
      await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await page.route('**/canvas-actors.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('function setResolution(scale){',
          'function setResolution(scale){(window.scales??=[]).push(scale)')
        await route.fulfill({response,body})
      })
    }
    await page.route('**/mobile-resolution.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('function sample(now){',
        `$&
          const step=window.burst?.shift()??(window.uneven!=null?(window.uneven++%2?34:50):window.interval||16)
          now=window.testClock=(window.testClock||0)+step
          if(window.busyDrag)window.drawCount++
        `)
        .replace('function painted(now=performance.now()){',`$&
          now=window.testClock+(window.busyDrag&&window.burst?.length?23:8)
        `)
        .replace('function touch(stamp,now=performance.now(),combatDrag=false){',`$&
          if(window.liftStamp===stamp)window.measuredLift=true
          if(window.aimBatch&&combatDrag)window.aimDelay=aimBatch.end-stamp
          now=window.testClock
          stamp=now-(window.touchWait||0)
          if(combatDrag&&(window.dragWait||window.aimBatch)){
            stamp=now-(window.aimDelay??window.dragWait)
            window.burst=window.busyDrag?[16,28,34]:[49,33,41]
          }
          if(window.touchWait&&window.uneven==null)window.burst??=[40,55]
        `)
      await route.fulfill({response,body})
    })
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.tap('#play')
    await page.locator('.stage[aria-busy=false] canvas').waitFor()
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        window.game=this
        return tick.call(this,dt)
      }
    })
    await page.tap('.confirm button')
    await page.waitForFunction(()=>window.game?.time>.1)
    const sizes=()=>page.evaluate(()=>{
      const ground=document.querySelector('[data-layer=ground]')
      const field=ground?world:overlay
      return {world:world.width*world.height,hud:overlay.width*overlay.height,
        ground:ground&&ground.width*ground.height,view:[field.clientWidth,field.clientHeight]}
    })
    const full=await sizes()
    if(canvas)assert.equal(full.ground,null)
    else assert.equal(full.world,full.hud)
    assert.deepEqual(full.view,[844,390])
    const release=await holdControl(page,42,0)
    await page.waitForFunction(()=>game.input.move.x>.9)
    await page.evaluate(()=>window.interval=50)
    if(canvas)await page.waitForFunction(()=>window.scales?.length===2)
    else await page.waitForFunction(()=>world.width<innerWidth*1.2)
    const reduced=await sizes()
    if(canvas)assert.deepEqual(await page.evaluate(()=>scales),[.8,2/3])
    else assert.ok(reduced.world<full.world*.46&&reduced.ground<full.ground*.46)
    assert.equal(reduced.hud,full.hud)
    assert.deepEqual(reduced.view,full.view)
    assert.ok(await page.evaluate(()=>game.input.move.x>.9))
    await release()
    await page.waitForFunction(()=>!game.input.move.x)
    await page.setViewportSize({width:390,height:844})
    if(canvas)await page.waitForFunction(()=>overlay.clientWidth===390&&overlay.height>overlay.width)
    else await page.waitForFunction(()=>world.clientWidth===390&&world.height>world.width)
    assert.deepEqual((await sizes()).view,[390,844])
    await page.evaluate(()=>window.interval=16)
    if(canvas){
      await page.waitForFunction(()=>scales.at(-1)===1,null,{timeout:30000})
      assert.deepEqual(await page.evaluate(()=>scales),[.8,2/3,.8,1])
    }else await page.waitForFunction(()=>world.width===overlay.width&&world.height===overlay.height,null,{timeout:30000})
    const restored=await sizes()
    assert.equal(restored.world,full.world)
    assert.equal(restored.hud,full.hud)
    // Canvas gets just two slow frames after the queued touch. WebGL
    // sees alternating heavy and light frames, never eight misses in a row.
    const boxes=()=>page.locator('#status,#buffs,#score,#pause,#stick,#attack,.spell').evaluateAll(list=>list.map(el=>{
      const {x,y,width,height}=el.getBoundingClientRect()
      return [x,y,width,height]
    }))
    const original=await boxes()
    if(!canvas){
      await page.evaluate(()=>window.uneven=0)
      await page.waitForFunction(()=>window.uneven>=8)
      assert.deepEqual(await sizes(),restored)
    }
    await page.evaluate(canvas=>window.touchWait=canvas?70:60,canvas)
    const lift=await holdControl(page,-36,0)
    await page.waitForFunction(canvas=>game.input.move.x<-.9&&
      (canvas?scales.length>4:world.width<overlay.width),canvas)
    if(canvas){
      assert.deepEqual(await page.evaluate(()=>scales.slice(4)),[2/3])
      assert.deepEqual(await sizes(),restored)
    }else{
      const lagged=await sizes()
      assert.ok(Math.abs(lagged.world/restored.world-.64)<.005)
      assert.equal(lagged.hud,restored.hud)
      assert.deepEqual(lagged.view,restored.view)
      assert.ok(await page.evaluate(()=>window.uneven<34))
    }
    assert.deepEqual(await boxes(),original)
    await lift()
    await page.waitForFunction(()=>!game.input.move.x)
    if(canvas){
      // Only the captured movement gets delayed. A 30 ms wait and two
      // slow frames separated by a 33 ms draw should still bring relief.
      await page.evaluate(()=>window.touchWait=0)
      await page.waitForFunction(()=>scales.at(-1)===1,null,{timeout:30000})
      const before=await boxes()
      await page.evaluate(()=>window.dragWait=30)
      const end=await holdControl(page,36,0)
      await page.waitForFunction(()=>game.input.move.x>.9&&scales.at(-1)===2/3)
      assert.deepEqual(await page.evaluate(()=>scales.slice(5)),[.8,1,2/3])
      assert.deepEqual(await boxes(),before)
      assert.deepEqual(await sizes(),restored)
      await end()
      await page.waitForFunction(()=>!game.input.move.x)
      // A late precision swipe can arrive bundled with a fresh endpoint.
      // The first movement measures the wait, the last sets the crosshair.
      await page.evaluate(()=>window.dragWait=0)
      await page.waitForFunction(()=>scales.at(-1)===1,null,{timeout:30000})
      await page.evaluate(()=>{
        Object.assign(game.settings,{preciseAttack:'precise',precisionCast:'lift'})
        window.addEventListener('pointerdown',e=>{
          const id=e.pointerId
          const batch=move=>{
            if(move.pointerId!==id)return
            window.removeEventListener('pointermove',batch,true)
            window.aimBatch={end:move.timeStamp,reads:0}
            const first={clientX:move.clientX+18,clientY:move.clientY+30,timeStamp:move.timeStamp-30}
            Object.defineProperty(move,'getCoalescedEvents',{value:()=>{
              aimBatch.reads++
              return [first,move]
            }})
          }
          window.addEventListener('pointermove',batch,true)
          window.addEventListener('pointerup',up=>window.liftStamp=up.timeStamp,{capture:true,once:true})
        },{capture:true,once:true})
      })
      const releaseAim=await holdControl(page,-36,0,'#attack')
      await page.waitForFunction(()=>window.aimBatch&&game.input.precision?.x<0)
      assert.deepEqual(await page.evaluate(()=>[window.aimDelay,aimBatch.reads]),[30,1])
      await page.waitForFunction(()=>scales.at(-1)===2/3)
      assert.ok(await page.isVisible('#skillWheel'))
      assert.ok(await page.evaluate(()=>Math.abs(game.input.precision.y)<.1))
      assert.deepEqual(await boxes(),before)
      await releaseAim()
      await page.waitForFunction(()=>!game.input.precision)
      assert.ok(await page.evaluate(()=>window.measuredLift))
      // Two consecutive draws take 23 ms each. The browser delivers a
      // late steering turn, but neither frame reaches the 35 ms threshold.
      await page.evaluate(()=>window.aimBatch=null)
      await page.waitForFunction(()=>scales.at(-1)===1,null,{timeout:30000})
      await page.evaluate(()=>{window.busyDrag=true;window.drawCount=0})
      await page.waitForFunction(()=>window.drawCount>=18)
      assert.equal(await page.evaluate(()=>scales.at(-1)),1)
      const prior=await boxes()
      await page.evaluate(()=>window.dragWait=30)
      const stop=await holdControl(page,-36,0)
      await page.waitForFunction(()=>game.input.move.x<-.9&&scales.at(-1)===2/3)
      assert.deepEqual(await boxes(),prior)
      assert.deepEqual(await sizes(),restored)
      await stop()
      await page.waitForFunction(()=>!game.input.move.x)
    }
    assert.deepEqual(errors,[])
    console.log(canvas?'Canvas':'WebGL','3× touch display, joystick, rotation and recovery',full,reduced,restored)
  }finally{await browser.close()}
}
run(false).then(()=>run(true)).catch(e=>{console.error(e);process.exitCode=1})
