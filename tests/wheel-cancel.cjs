const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(9000)
    // Only the dwell clock is controlled. Browser animation frames, pointer
    // capture, the cast and the simulation continue to run normally.
    await p.route('**/skill-wheel.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replaceAll('now=performance.now()','now=window.dwell')
      await route.fulfill({response,body})
    })
    // Pointer events carry the sample time. A delayed release can arrive
    // after the frame that lit the red cancel target.
    await p.addInitScript(()=>{
      for(const type of ['pointermove','pointerup']){
        window.addEventListener(type,e=>{
          const value=type==='pointerup'&&window.releaseAt!=null?window.releaseAt:window.dwell
          if(value!=null)Object.defineProperty(e,'timeStamp',{value})
        },true)
      }
    })
    const time=t=>p.evaluate(t=>window.dwell=t,t)
    const center=async selector=>{
      const b=await p.locator(selector).boundingBox()
      return {x:b.x+b.width/2,y:b.y+b.height/2}
    }
    const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')))
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await time(0)
    await p.tap('#settings')
    await p.tap('.cancelDelay button')
    assert.equal(await p.inputValue('[name=cancelDelay]'),'99')
    await p.tap('.gestureGuide summary')
    await p.waitForSelector('.gestureHand img[src]')
    await p.locator('.gestureField').evaluate(el=>el.scrollIntoView({block:'center'}))
    const a=await center('.gestureSkill'),b=await center('.gestureTarget')
    const drag=async()=>{
      await p.mouse.move(a.x,a.y)
      await p.mouse.down()
      await p.mouse.move(b.x,b.y)
      await p.waitForSelector('.gestureTarget.waiting')
      await p.waitForFunction(()=>Math.abs(parseFloat(getComputedStyle(document.querySelector('.gestureSkill img')).scale)-.85)<.001)
      assert.equal(await p.innerText('.gestureHint'),'Hold to cancel')
    }
    await drag()
    await time(49.5)
    await p.waitForFunction(()=>document.querySelector('.gestureTarget').style.getPropertyValue('--cancel-progress')==='0.5')
    await time(98)
    await p.mouse.up()
    assert.match(await p.innerText('.gestureHint'),/Released at 100%/)
    await drag()
    await time(197)
    await p.waitForSelector('.gestureTarget.active')
    await p.mouse.up()
    assert.match(await p.innerText('.gestureHint'),/Canceled/)
    // The practice wheel must agree with combat at the edge of Cancel.
    // End half a pixel outside the last reported touch after the dwell.
    await p.evaluate(async()=>{
      const {cancelRadius}=await import('./skill-wheel.js')
      const r=document.querySelector('.gestureTarget').getBoundingClientRect()
      const x=r.left+r.width/2-cancelRadius(r.width),y=r.top+r.height/2
      const skill=document.querySelector('.gestureSkill')
      skill.addEventListener('pointerdown',()=>{
        for(const [type,offset] of [['pointermove',.25],['pointerup',-.25]]){
          skill.addEventListener(type,e=>Object.defineProperties(e,{
            pointerType:{value:'touch'},clientX:{value:x+offset},clientY:{value:y}
          }),{capture:true,once:true})
        }
      },{once:true})
    })
    await drag()
    await time(296)
    await p.waitForSelector('.gestureTarget.active')
    await p.mouse.up()
    assert.match(await p.innerText('.gestureHint'),/Canceled/)
    // A rounded lift just beyond the buffer must keep the smart tap
    // seen in practice, even when the wheel hasn't opened yet.
    await p.evaluate(()=>{
      const skill=document.querySelector('.gestureSkill')
      skill.addEventListener('pointerdown',down=>{
        for(const [type,distance] of [['pointermove',9.75],['pointerup',10.25]]){
          skill.addEventListener(type,e=>Object.defineProperties(e,{
            pointerType:{value:'touch'},clientX:{value:down.clientX-distance},clientY:{value:down.clientY}
          }),{capture:true,once:true})
        }
      },{once:true})
    })
    await p.mouse.move(a.x,a.y)
    await p.mouse.down()
    await p.mouse.move(a.x-10,a.y)
    await p.mouse.up()
    assert.equal(await p.innerText('.gestureHint'),'Tap · Auto aim')
    await p.tap('form.settings .gold')
    assert.equal((await saved()).cancelDelay,99)
    await p.reload()
    await p.tap('#play')
    await p.tap('.roster button:has-text("Wang Zhaojun")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(...args){
        if(!this.time){window.game=this;this.bot=()=>{};Object.assign(this.player,{x:50,y:50})}
        return tick.apply(this,args)
      }
    })
    await p.tap('.confirm button')
    await p.waitForSelector('#score b')
    await p.tap('#pause')
    await p.tap('.pauseMenu nav button:nth-child(3)')
    const input=p.locator('[name=cancelDelay]')
    assert.equal(await input.inputValue(),'99')
    await input.press('End')
    assert.equal((await saved()).cancelDelay,200)
    await p.tap('[name=edgeCancel]')
    await p.tap('#resume')
    if(!process.env.WEBKIT){
      const cdp=await p.context().newCDPSession(p)
      const start=await center('.spell.s0')
      const touch=(type,dy)=>cdp.send('Input.dispatchTouchEvent',{type,
        touchPoints:dy==null?[]:[{x:start.x,y:start.y-dy,id:1}]})
      const meter=async mode=>{
        await time(100)
        await p.waitForFunction(()=>document.querySelector('#skillWheel.waiting')?.style.getPropertyValue('--cancel-progress')==='0.5')
        const hint=p.locator('#skillWheel b')
        assert.equal(await hint.innerText(),'Hold to cancel')
        const fits=()=>hint.evaluate(el=>{
          const r=el.getBoundingClientRect(),safe=document.querySelector('#battleControls').getBoundingClientRect()
          return r.width>0&&r.height>0&&r.left>=safe.left&&r.right<=safe.right&&r.top>=safe.top&&r.bottom<=safe.bottom
        })
        assert.ok(await fits(),mode+' waiting caption')
        if(process.env.CAPTURE)await p.screenshot({path:'.work/cancel-'+mode+'-hold.png'})
        await time(200)
        await p.waitForSelector('#skillWheel.active')
        assert.equal(await hint.innerText(),'Release to cancel')
        assert.ok(await fits(),mode+' active caption')
        if(process.env.CAPTURE)await p.screenshot({path:'.work/cancel-'+mode+'-release.png'})
      }
      // The long-press inspector uses wall time. Isolate it from the
      // controlled drag clock when the renderer takes a second per frame.
      await p.evaluate(()=>{game.settings.holdSkillInfo=false;game.settings.edgeCancel=false})
      await time(0)
      await touch('touchStart',0)
      await touch('touchMove',25)
      await p.waitForSelector('#cancelCast')
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...await center('#cancelCast'),id:1}]})
      await p.waitForSelector('#cancelCast.waiting')
      await meter('button')
      await touch('touchEnd')
      assert.ok(await p.evaluate(()=>!game.player.cd[0]&&!game.scouts.length))
      await p.evaluate(()=>game.settings.edgeCancel=true)
      await time(0)
      await touch('touchStart',0)
      await touch('touchMove',140)
      await p.waitForSelector('#skillWheel.edge.waiting')
      assert.equal(await p.evaluate(()=>game.input.cancel),false)
      if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'waiting.jpg'})
      await meter('edge')
      await touch('touchEnd')
      assert.ok(await p.evaluate(()=>!game.player.cd[0]&&!game.scouts.length))
      await touch('touchStart',0)
      await touch('touchMove',140)
      await p.waitForSelector('#skillWheel.waiting')
      await time(400)
      await p.waitForSelector('#skillWheel.active')
      await touch('touchMove',25)
      await p.waitForSelector('#skillWheel:not(.active):not(.waiting)')
      await touch('touchMove',140)
      await p.waitForSelector('#skillWheel.waiting')
      await p.evaluate(()=>window.releaseAt=599)
      await time(605)
      await p.waitForSelector('#skillWheel.active')
      await touch('touchEnd')
      await p.waitForSelector('.spell.s0.cool')
      // The cooldown starts on input. Scouting begins at the release event.
      await p.waitForFunction(()=>!game.player.iceCast&&game.scouts.length>0)
      assert.equal(await p.evaluate(()=>game.scouts.length),1)
    }
    assert.deepEqual(errors,[])
    console.log('Cancel protection, timing, practice and persistence passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
