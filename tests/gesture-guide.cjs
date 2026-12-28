const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Skip straight to the middle of a hold, past its deadline and into the
// gap between swipes. No dependence on the host display frame rate.
async function playback(browser){
  const p=await browser.newPage({viewport:{width:740,height:320},hasTouch:true})
  const start=Date.now()
  await p.clock.install({time:new Date(start)})
  await p.goto('http://127.0.0.1:4180/')
  await p.tap('#settings')
  await p.locator('[name=cancelDelay]').press('End')
  await p.tap('.gestureGuide summary')
  await p.waitForFunction(()=>document.querySelector('.gestureHand').style.opacity==='1')
  await p.clock.pauseAt(new Date(start+60000))
  for(const edge of [false,true]){
    if(edge)await p.locator('[name=edgeCancel]').evaluate(b=>b.click())
    await p.locator('.gestureChoices button:last-child').evaluate(b=>b.click())
    const zone=p.locator(edge?'.gestureWheel':'.gestureTarget')
    const cue=p.locator('.gestureCue')
    await p.clock.fastForward(925)
    assert.equal(await cue.textContent(),'Hold to cancel')
    const progress=await zone.evaluate(el=>Number(el.style.getPropertyValue('--cancel-progress')))
    assert.ok(progress>0&&progress<1)
    if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+(edge?'ring':'target')+'-hold.jpg'})
    await p.clock.fastForward(300)
    assert.equal(await cue.textContent(),'Release to cancel')
    assert.ok(await zone.evaluate(el=>el.classList.contains('active')))
    if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+(edge?'ring':'target')+'-ready.jpg'})
    await p.clock.fastForward(400)
    assert.equal(await cue.textContent(),'')
    assert.ok(!await zone.evaluate(el=>el.matches('.waiting,.active')))
  }
  await p.close()
}

async function run(){
  const browser=await launch()
  try{
    await playback(browser)
    for(const [width,height] of [[1280,720],[320,568],[740,320],[390,844]]){
      const hasTouch=width<1000,reduce=width===320
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:reduce?'reduce':'no-preference'})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const saved=()=>p.evaluate(()=>localStorage.getItem('hok.preferences'))
      const open=async()=>{
        await press('.gestureGuide summary')
        await p.waitForFunction(()=>document.querySelector('.gestureHand').style.opacity==='1')
        assert.ok(await p.evaluate(()=>['.gestureGuide','.wheelSettings','.gestureLesson'].every(s=>{
          const el=document.querySelector(s)
          return el.scrollWidth<=el.clientWidth+1
        })))
      }
      async function drag(kind,origin='fixed'){
        await p.locator('.gestureField').evaluate(e=>e.scrollIntoView({block:'center'}))
        const b=await p.locator('.gestureSkill').boundingBox()
        const x=Math.round(b.x+b.width*.76),y=Math.round(b.y+b.height/2)
        const radius=(await p.locator('.gestureWheel').boundingBox()).width/2
        const distance=Math.round(radius*.7)
        const aperture=await p.locator('.gestureTarget').boundingBox()
        const end=kind==='cancel'?[aperture.x+aperture.width/2,aperture.y+aperture.height/2]:
          kind==='edge'?[x+radius*1.5,y]:[x+distance,y]
        await p.locator('.gestureSkill').evaluate(b=>{
          if(b.dataset.tracking)return
          b.dataset.tracking='true'
          window.coords=[]
          for(const type of ['pointerdown','pointermove'])b.addEventListener(type,e=>{
            if(type==='pointerdown')coords.length=0
            coords.push([e.clientX,e.clientY])
          },{capture:true})
        })
        if(hasTouch&&!process.env.WEBKIT){
          const client=await p.context().newCDPSession(p)
          for(const [type,point] of [['touchStart',[x,y]],['touchMove',end],['touchEnd']]){
            await client.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{x:point[0],y:point[1]}]:[]})
          }
          await client.detach()
        }else{
          await p.mouse.move(x,y)
          await p.mouse.down()
          await p.mouse.move(...end,{steps:4})
          await p.mouse.up()
        }
        const result=await p.innerText('.gestureHint')
        if(kind!=='cast')assert.match(result,/Canceled/)
        else{
          const [start,end]=await p.evaluate(()=>[coords[0],coords.at(-1)])
          const measured=Math.hypot(end[0]-start[0],end[1]-start[1])
          assert.ok(Math.abs(measured-distance)<1)
          const ratio=Number(result.match(/Released at (\d+)%/)?.[1])
          const fromButton=Math.hypot(end[0]-b.x-b.width/2,end[1]-b.y-b.height/2)
          assert.equal(ratio,Math.min(100,Math.round((origin==='fixed'?fromButton:measured)/radius*100)))
          console.log(width,measured,radius,ratio)
        }
      }
      await p.goto('http://127.0.0.1:4180/')
      const before=await saved()
      await press('#settings')
      await p.selectOption('[name=wheelHero]','109')
      await p.selectOption('[name=skillWheel]','precise')
      await open()
      await press('.gestureChoices button:nth-child(2)')
      assert.match(await p.innerText('.gestureHint'),/Daji · Strike a Pose/)
      await press('.gestureChoices button:last-child')
      await p.waitForSelector('.gestureTarget.active')
      assert.equal(await p.textContent('.gestureCue'),'Release to cancel')
      if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'gesture-'+width+'.jpg'})
      await drag('cancel')
      assert.equal(await p.textContent('.gestureCue'),'')
      await drag('cast')
      await p.selectOption('[name=wheelOrigin]','finger')
      await drag('cast','finger')
      await p.check('[name=edgeCancel]')
      assert.ok(await p.isHidden('.gestureTarget'))
      await p.selectOption('[name=skillWheel]','custom')
      await p.locator('[name=skillRadius]').press('End')
      assert.equal(await p.inputValue('[name=skillRadius]'),'175')
      assert.ok(await p.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect()
        const field=rect('.gestureField'),wheel=rect('.gestureWheel')
        const inset=wheel.width*.175
        return Math.abs(wheel.width/2/rect('.gestureSkill').width-1.75)<.01&&
          wheel.top-inset>=field.top&&wheel.left-inset>=field.left&&
          wheel.bottom+inset<=field.bottom&&wheel.right+inset<=field.right
      }))
      await drag('edge','finger')
      // A quick swipe can suppress the next native click on touch.
      // Exercise both settings actions immediately after release.
      await press('form.settings > [type=button]')
      assert.ok(await p.isHidden('form.settings'))
      assert.equal(await saved(),before)
      if(hasTouch){
        await press('#settings')
        await p.selectOption('[name=skillWheel]','quick')
        await open()
        await drag('cancel')
        await press('form.settings > .gold')
        assert.ok(await p.isHidden('form.settings'))
        assert.equal(JSON.parse(await saved()).skillWheel,'quick')
      }
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(...args){
          window.match=this
          return tick.apply(this,args)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.match?.time>0)
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      const state=()=>p.evaluate(()=>[match.time,match.player.mana,...match.player.cd,match.input.aiming])
      const paused=await state()
      await open()
      await drag('cast')
      await drag('cancel')
      assert.deepEqual(await state(),paused)
      await press('#resume')
      await p.waitForFunction(t=>match.time>t,paused[0])
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'gesture lessons, drag, cancel, settings draft and paused match passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
