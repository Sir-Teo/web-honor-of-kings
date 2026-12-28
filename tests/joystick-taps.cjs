// Chromium's input protocol dispatches the two fingers independently.
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height] of [[740,320],[360,780]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(10000)
      const cdp=await p.context().newCDPSession(p)
      const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const center=async(selector,id=2)=>{
        const {x,y,width,height}=await p.locator(selector).boundingBox()
        return {id,x:x+width/2,y:y+height/2}
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#play')
      await p.tap('.roster button:has-text("Gao")')
      await p.tap('#commonPick')
      await p.tap('[data-common=teleport]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          // Keep the simulation still so the next tick cannot interrupt
          // Recall due to the joystick before we inspect the button actions.
          if(window.game)return
          tick.call(this,dt)
          window.game=this
          this.player.hp-=500
          this.settings.holdSkillInfo=false
          window.actions=[]
          for(const id of ['recovery','recall','common','shadow']){
            document.getElementById(id).addEventListener('click',()=>actions.push(id))
          }
        }
      })
      await p.tap('.confirm button')
      await p.waitForFunction(()=>window.game)
      const stick=await center('#stick',1),move={...stick,x:stick.x+32}
      const toolbar=async expanded=>{
        await p.setViewportSize({width,height:height+(expanded?64:0)})
        await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      }
      const heldBox=async(selector,box)=>{
        const now=await p.locator(selector).boundingBox()
        for(const key of ['x','y','width','height'])assert.ok(Math.abs(now[key]-box[key])<.1,
          selector+' changed '+key+' under the finger')
      }
      // A second contact on the same button cannot make an old touch
      // valid after defeat. The following fresh taps must still work.
      for(const id of ['shadow','common']){
        const first=await center('#'+id,1),second={...first,id:2,x:first.x+7}
        await touch('touchStart',first)
        await p.evaluate(()=>game.player.life++)
        await touch('touchStart',first,second)
        await touch('touchEnd',first)
        await touch('touchEnd')
        assert.ok(await p.evaluate(()=>!game.player.shadowReady))
        assert.ok(await p.isHidden('#portalMap'))
      }
      // Reverse the usual order. Starting the stick after the button
      // suppresses the primary compatibility click, even without a resize.
      for(const enabled of [false,true]){
        for(const id of ['shadow','common']){
          await p.evaluate(enabled=>{
            game.settings.holdSkillInfo=enabled
            actions.length=0
          },enabled)
          const press=await center('#'+id,1),other={...stick,id:2},steer={...move,id:2}
          await touch('touchStart',press)
          await touch('touchStart',press,other)
          await touch('touchMove',press,steer)
          // Lift immediately so waiting for a slow draw cannot turn
          // the short press into an intentional one-second inspection.
          await touch('touchEnd',press)
          assert.deepEqual(await p.evaluate(()=>actions),[id])
          assert.ok(await p.evaluate(()=>game.input.move.x>.9))
          if(id==='shadow')assert.ok(await p.evaluate(()=>game.player.shadowReady>game.time))
          else{
            await p.waitForSelector('#portalMap b[data-blocked]')
            assert.match(await p.innerText('#portalMap b'),/Release the joystick/)
            assert.match(await p.innerText('.travelTouch'),/Lift to select/)
            assert.ok(await p.isDisabled('.travelGo'))
            assert.match(await p.innerText('.travelTarget strong'),/tower/i)
            if(process.env.CAPTURE)await p.screenshot({path:'.work/travel-steering-'+width+'.jpg'})
          }
          await touch('touchEnd')
          assert.deepEqual(await p.evaluate(()=>actions),[id])
          if(id==='common'){
            await p.waitForSelector('.travelGo:enabled')
            assert.match(await p.innerText('.travelTouch'),/Release to go/)
            assert.ok(await p.evaluate(()=>!game.player.teleport))
            await p.tap('.travelCancel')
          }
          await p.evaluate(()=>{
            actions.length=0
            game.player.shadowReady=game.player.fade=0
            game.settings.holdSkillInfo=false
          })
        }
      }
      await touch('touchStart',stick)
      await touch('touchMove',move)
      const tap=async selector=>{
        const box=await p.locator(selector).boundingBox()
        const point=await center(selector)
        point.x+=box.width*.4
        await touch('touchStart',move,point)
        await toolbar(true)
        await heldBox(selector,box)
        await touch('touchEnd',point)
        assert.ok(await p.locator(selector).evaluate(el=>!el.style.position))
        await toolbar(false)
      }
      for(const back of [false,true])for(const selector of ['#recovery','#shadow','#recall','#common']){
        const point=await center(selector),away={id:2,x:width/2,y:height/2}
        await touch('touchStart',move,point)
        if(back)await toolbar(true)
        await touch('touchMove',move,away)
        if(back)await touch('touchMove',move,point)
        await touch('touchEnd',back?point:away)
        if(back)await toolbar(false)
      }
      assert.deepEqual(await p.evaluate(()=>actions),[])
      await p.evaluate(()=>game.settings.holdSkillInfo=true)
      for(const selector of ['#shadow','#common']){
        const point=await center(selector)
        await touch('touchStart',move,point)
        await p.waitForSelector('#skillTip')
        await toolbar(true)
        await touch('touchEnd',point)
        await p.waitForSelector('#skillTip',{state:'hidden'})
        await toolbar(false)
      }
      assert.deepEqual(await p.evaluate(()=>actions),[])
      await p.evaluate(enabled=>game.settings.holdSkillInfo=enabled,width===360)
      await tap('#recovery')
      await tap('#shadow')
      await tap('#recall')
      // Recall refuses an active movement command. Center the same
      // thumb and retry without lifting it or relying on a native click.
      assert.ok(await p.evaluate(()=>game.input.move.x>0&&!game.player.recall))
      await touch('touchMove',stick)
      const recall=await center('#recall')
      await touch('touchStart',stick,recall)
      await touch('touchEnd',recall)
      assert.ok(await p.evaluate(()=>!game.input.move.x&&game.player.recall>game.time))
      await touch('touchMove',move)
      await tap('#common')
      assert.deepEqual(await p.evaluate(()=>actions),['recovery','shadow','recall','recall','common'])
      assert.ok(await p.evaluate(()=>game.input.move.x>0&&game.player.recoveryReady>game.time&&
        game.player.shadowReady>game.time))
      assert.ok(await p.isVisible('#portalMap'))
      await touch('touchEnd')
      await p.tap('#portalMap .travelCancel')
      // A primary lift may get a native click after the buttons move.
      // Verify a single activation even when another control moves underneath.
      await p.evaluate(()=>{actions.length=0;game.settings.holdSkillInfo=false})
      for(const selector of ['#shadow','#recovery','#common']){
        const point=await center(selector,1)
        await touch('touchStart',point)
        await toolbar(true)
        await touch('touchEnd')
        await toolbar(false)
      }
      assert.deepEqual(await p.evaluate(()=>actions),['shadow','recovery','common'])
      await p.tap('#portalMap .travelCancel')

      // Some devices round only the lift. With a fractional start these
      // two touches end at the same 10.25px, but only one actually slid.
      await p.evaluate(enabled=>{
        actions.length=0
        game.settings.holdSkillInfo=enabled
        window.addEventListener('pointerup',e=>{
          if(!e.isPrimary)Object.defineProperty(e,'clientX',{value:Math.round(e.clientX)})
        },true)
      },width===360)
      await touch('touchStart',stick)
      await touch('touchMove',move)
      const ids=['shadow','recovery','recall','common']
      for(const distance of [10.25,9.875]){
        for(const id of ids){
          const down=await center('#'+id)
          down.x=Math.floor(down.x)+.75
          const end={...down,x:down.x+distance}
          await touch('touchStart',move,down)
          await touch('touchMove',move,end)
          await touch('touchEnd',end)
        }
        assert.deepEqual(await p.evaluate(()=>actions),distance>10?[]:ids)
      }
      assert.ok(await p.evaluate(()=>game.input.move.x>0))
      await touch('touchEnd')
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
