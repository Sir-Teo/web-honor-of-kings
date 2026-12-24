const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      if(width===320)await p.emulateMedia({reducedMotion:'reduce'})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const spell=()=>hasTouch?press('#common'):p.keyboard.press('g')
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.world=scene;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(8)')
      if(width===1280){
        await p.keyboard.press('b')
        await p.keyboard.press('p')
        await p.keyboard.press('2')
        await p.waitForSelector('.popular',{state:'detached'})
        await press('.loadouts .gold')
      }else{
        await press('#commonPick')
        await press('[data-common=teleport]')
      }
      assert.match(await p.innerText('#commonPick'),/Teleport/)
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        window.showing=name=>world.children.some(m=>m.name===name&&m.visible)
        const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage
        ctx.drawImage=function(image,...args){
          if(this.canvas.id==='mini'&&image.src?.endsWith('/map-exit-lit.png'))
            window.destinationMarker=args
          return draw.call(this,image,...args)
        }
        Match.prototype.tick=function(dt){
          if(window.hold&&this.player.teleport&&this.player.teleport.end-this.time<1.4)return
          if(!this.time){
            window.game=this
            this.time=710
            this.bot=()=>{}
            this.wave=Infinity
            Object.assign(this.player,{x:50,y:50})
            window.ruin=this.defenses.find(v=>v.team===0&&v.lane===2&&v.tier===2)
            ruin.hp=0
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      assert.equal(await p.evaluate(()=>game.player.common),'teleport')
      assert.equal(await p.isVisible('#portal'),false)
      if(hasTouch){
        const cdp=await p.context().newCDPSession(p)
        const {x,y,width:w,height:h}=await p.locator('#common').boundingBox()
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+w/2,y:y+h/2}]})
        await p.waitForSelector('#skillTip')
        assert.match(await p.textContent('#skillTip'),/Teleport.*Lift to close/s)
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        await p.waitForSelector('#skillTip',{state:'hidden'})
        assert.ok(await p.isHidden('#portalMap'))
      }else{
        await p.hover('#common')
        await p.waitForSelector('#skillTip')
        assert.match(await p.textContent('#skillTip'),/Teleport.*Press G to select a destination/s)
        await p.mouse.move(width/2,height/2)
      }
      const map='#portalMap canvas'
      await spell()
      await p.waitForSelector(map)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/tele-map-'+width+'.jpg'})
      const box=await p.locator(map).boundingBox()
      assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height)
      const select=async(x,y)=>{
        const a=box.x+box.width*x/100,b=box.y+box.height*y/100
        if(hasTouch)await p.touchscreen.tap(a,b)
        else await p.mouse.click(a,b)
      }
      await select(95,5)
      assert.ok(await p.isVisible(map))
      if(hasTouch)await press('#portalMap .travelCancel')
      else await p.keyboard.press('Escape')
      assert.equal(await p.evaluate(()=>game.player.commonReady),0)
      await spell()
      if(!hasTouch){
        // Hold one member of a packed wave. Its replacement under the
        // pointer must never inherit the channel after the original dies.
        await p.evaluate(async()=>{
          const {deployWave}=await import('./waves.js')
          deployWave(game,0,1)
          const wave=game.units.filter(m=>m.kind==='minion'&&!m.team)
          for(const m of wave)Object.assign(m,{x:48,y:52})
          window.movingTarget=wave[0]
          movingTarget.hp=500
        })
        await p.mouse.move(box.x+.48*box.width,box.y+.52*box.height)
        await p.mouse.down()
        await p.waitForFunction(()=>document.querySelector('.travelHp').textContent.startsWith('500 /'))
        await p.evaluate(()=>Object.assign(movingTarget,{x:57,y:47,hp:350}))
        await p.waitForFunction(()=>document.querySelector('.travelHp').textContent.startsWith('350 /'))
        await p.evaluate(()=>movingTarget.hp=0)
        await p.waitForFunction(()=>document.querySelector('.travelTarget strong').textContent==='Target lost')
        await p.mouse.up()
        await p.keyboard.press('Enter')
        assert.ok(await p.isVisible(map))
        assert.ok(await p.isDisabled('.travelGo'))
        assert.equal(await p.evaluate(()=>game.player.commonReady),0)
      }
      await p.evaluate(()=>window.hold=true)
      const [x,y]=await p.evaluate(()=>[ruin.x,ruin.y])
      await select(x,y)
      await p.waitForFunction(()=>game.player.teleport?.v===ruin&&game.player.teleport.end-game.time<1.4&&showing('ms_CPgt_yym_001')&&document.querySelector('#common').textContent==='Cancel')
      assert.equal(await p.innerText('#common'),'Cancel')
      assert.equal(await p.getAttribute('#common','aria-label'),'Cancel Teleport')
      assert.ok(await p.locator('#common').evaluate(el=>getComputedStyle(el).color!=='rgba(0, 0, 0, 0)'))
      const [left,top]=await p.evaluate(()=>destinationMarker)
      assert.ok(Math.abs(left+11-x*2.4)<.01&&Math.abs(top+11-y*2.4)<.01)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/tele-origin-'+width+'.jpg'})
      await p.evaluate(()=>game.input.camera={x:ruin.x,y:ruin.y})
      await p.waitForFunction(()=>showing('raylang_yuanpan_001'))
      await p.evaluate(()=>game.input.camera=null)
      if(hasTouch)await spell()
      else await p.keyboard.press('Escape')
      await p.waitForFunction(()=>!game.player.teleport&&!showing('ms_CPgt_yym_001'))
      assert.equal(await p.evaluate(()=>game.player.commonDuration),50)
      assert.equal(await p.evaluate(()=>ruin.teleportGuards),0)
      await p.evaluate(()=>{game.player.commonReady=0;window.hold=false})
      await spell()
      await select(x,y)
      await p.waitForFunction(()=>game.player.teleport?.v===ruin)
      await p.waitForFunction(()=>!game.player.teleport&&showing('raylang_yuanpan_001'))
      assert.ok(await p.evaluate(()=>Math.hypot(game.player.x-ruin.x,game.player.y-ruin.y)<=1.01))
      assert.equal(await p.evaluate(()=>game.player.commonDuration),75)
      await p.waitForFunction(()=>!showing('raylang_yuanpan_001'))
      assert.deepEqual(errors,[])
      console.log(width,height,'Teleport selection, cancel, ruin arrival and effect cleanup OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
