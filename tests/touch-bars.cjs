const {observeBars}=require('./bar-anchors.cjs')
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const record=require('./recorded-touch.cjs')

async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:2})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(10000)
  await p.addInitScript(()=>{
    let seed=83
    Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  })
  await observeBars(p)
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await p.tap('#settings')
  const toggle='[name=tapHealthBars]'
  await p.tap('[aria-controls=optionsAttack]')
  assert.equal(await p.isChecked(toggle),false)
  await p.tap(toggle)
  await p.tap('[name=portraits]')
  await p.tap('.settings .gold')
  await p.tap('#play')
  await p.tap('.roster button:has-text("Hou Yi")')
  await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    const tick=Match.prototype.tick
    Match.prototype.tick=function(dt){
      // Hold simulation time while changing the painted targets. Resume
      // normal combat for the last tap and check the actual projectile.
      if(window.live){
        tick.call(this,dt)
        if(this.player.lastStrike)window.struck=this.player.lastStrike.target
        return
      }
      if(window.g)return
      window.g=this
      this.bot=this.defend=()=>{}
      this.wave=Infinity
      this.settings.autoAttack=false
      this.time=100
      Object.assign(this.player,{x:50,y:50})
      window.first=this.heroes[5]
      window.second=this.heroes[6]
      Object.assign(first,{x:54,y:50,revealed:200})
      Object.assign(second,{x:46,y:50,revealed:200})
      window.lock=()=>g.heroes.indexOf(g.lockedTarget())
    }
  })
  await p.tap('.confirm button')
  await p.waitForFunction(()=>window.g&&window.bars?.has(first)&&bars.has(second))
  const point=()=>p.evaluate(()=>bars.get(first))
  const tap=async()=>{
    const {x,y}=await point()
    await p.touchscreen.tap(x,y)
  }
  const state=()=>p.evaluate(()=>[lock(),g.heroes.indexOf(g.input.bufferedAttack?.target)])
  const empty=async()=>assert.deepEqual(await state(),[-1,-1])
  // Keep native hit testing and release, but queue the next pointerdown
  // from the frame the user actually touched.
  const queuePress=()=>p.evaluate(()=>{
    const stamp=performance.now()
    window.addEventListener('pointerdown',e=>{
      Object.defineProperty(e,'timeStamp',{value:stamp})
    },{capture:true,once:true})
    return bars.get(first)
  })
  assert.equal(await p.evaluate(()=>g.settings.portraits),false)
  if(width===844){
    // At the southeast edge the end of the painted bar is outside the
    // second skill button but within its expanded touch radius.
    const initial=await point()
    const [edge,row]=await p.evaluate(async()=>{
      const {combatRegions}=await import('./attack-buttons.js')
      const skill=document.querySelector('.spell.s2'),region=combatRegions({},[skill])
      Object.assign(g.player,{x:89,y:89})
      for(let y=90;y<98;y+=.5)for(let x=94;x<100;x+=.5){
        Object.assign(first,{x,y})
        bars.delete(first)
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        if(!bars.has(first))continue
        const b=bars.get(first),spot=[Math.round(b.x+b.width*.4),Math.round(b.y+9)]
        if(document.elementFromPoint(...spot)?.id==='overlay'&&region(...spot)===skill)return spot
      }
      throw Error('No bar beside the second skill')
    })
    await p.touchscreen.tap(edge,row)
    assert.equal(await p.evaluate(()=>lock()),5)
    await p.evaluate(()=>g.lockTarget(null))
    await p.evaluate(async()=>{
      const skill=document.querySelector('.spell.s2'),down=skill.onpointerdown
      window.skillPressed=false
      skill.onpointerdown=e=>{window.skillPressed=true;down(e)}
    })
    // Delay delivery beyond the tap window while the bar is still
    // visible. A discarded target must not leave the skill free to cast.
    await queuePress()
    await p.waitForTimeout(410)
    await p.touchscreen.tap(edge,row)
    await empty()
    assert.equal(await p.evaluate(()=>skillPressed),false,'expired bar press reached a skill')
    await queuePress()
    await p.evaluate(async()=>{
      // A dead target must not turn a delayed tap into a skill press.
      first.hp=0
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    })
    await p.touchscreen.tap(edge,row)
    await empty()
    assert.equal(await p.evaluate(()=>skillPressed),false,'canceled bar press reached a skill')
    await p.evaluate(()=>{
      first.hp=first.max
      Object.assign(g.player,{x:50,y:50})
      Object.assign(first,{x:54,y:50})
    })
    await p.waitForFunction(x=>Math.abs(bars.get(first).x-x)<3,initial.x)
  }
  await tap()
  assert.deepEqual(await state(),[5,5])
  const a=await point()
  await p.touchscreen.tap(a.x-a.width*.64,a.y)
  await empty()

  const c=browser.browserType().name()==='chromium'&&await p.context().newCDPSession(p)
  const send=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
  if(c){
    // A new bar unlock takes precedence over a different held portrait.
    await p.evaluate(()=>{g.settings.portraits=true;g.lockHero(first)})
    const portrait=p.locator('#portraits button:nth-child(2)')
    await portrait.waitFor()
    const box=await portrait.boundingBox()
    const press={x:box.x+box.width/2,y:box.y+box.height/2,id:1}
    await send('touchStart',press)
    const {x,y}=await point(),bar={x,y,id:2}
    assert.deepEqual(await state(),[5,-1])
    await send('touchStart',press,bar)
    await send('touchEnd',bar)
    await empty()
    await send('touchEnd')
    await empty()
    // A lock chosen on a hardware keyboard must also win while the
    // older finger still owns a field tap. L never orders a swing.
    await p.evaluate(()=>g.lockHero(first))
    await send('touchStart',bar)
    await p.keyboard.press('l')
    assert.deepEqual(await state(),[6,-1])
    await send('touchEnd')
    assert.deepEqual(await state(),[6,-1],'old unlock must not attack after cycling')
    await p.evaluate(()=>{g.lockHero(null);g.settings.portraits=false})
    await portrait.waitFor({state:'hidden'})
  }
  // Put a real enemy bar in the floating stick's starting zone, clear of
  // the visible joystick. A tap targets and a drag steers from that bar.
  await p.evaluate(()=>{Object.assign(first,{x:46,y:54});second.x=54})
  await p.waitForFunction(()=>bars.get(first).x<innerWidth/2)
  assert.ok(await p.evaluate(async()=>{
    const {followZone}=await import('./touch-layout.js')
    const area=followZone(document.querySelector('#stick').parentElement.getBoundingClientRect())
    const {x,y}=bars.get(first)
    return x>=area.left&&x<area.right&&y>area.top&&y<=area.bottom&&document.elementFromPoint(x,y).id==='overlay'
  }))
  for(const mode of ['follow','visual']){
    await p.evaluate(mode=>g.settings.stickMode=mode,mode)
    await tap()
    assert.deepEqual(await state(),[5,5],mode+' tap inside movement zone')
    await tap()
    await empty()
    if(!c)continue
    const {x,y}=await point(),bar={x,y,id:1},back={...bar,x:x+3},right={...bar,x:x+30}
    await p.evaluate(()=>g.settings.portraits=true)
    await send('touchStart',bar)
    await p.keyboard.press('l')
    await send('touchEnd')
    assert.deepEqual(await state(),[5,-1],mode+' tap cannot clear the new lock')
    await p.evaluate(()=>{g.lockTarget(null);g.settings.portraits=false})
    await send('touchStart',bar)
    await send('touchMove',back)
    assert.ok(await p.evaluate(()=>!document.querySelector('#stick.engaged')&&!g.input.move.x))
    await send('touchEnd')
    assert.deepEqual(await state(),[5,5],mode+' small finger drift')
    await p.evaluate(()=>g.lockTarget(null))
    // A browser can round a stationary lift across the movement threshold.
    await p.evaluate(()=>window.addEventListener('pointerdown',e=>{
      window.addEventListener('pointerup',up=>Object.defineProperty(up,'clientX',
        {value:e.clientX+8}),{capture:true,once:true})
    },{capture:true,once:true}))
    await send('touchStart',bar)
    await send('touchMove',{...bar,x:x+7.75})
    await send('touchEnd')
    assert.deepEqual(await state(),[5,5],mode+' rounded lift after small finger drift')
    await p.evaluate(()=>g.lockTarget(null))
    await send('touchStart',bar)
    await send('touchMove',right)
    await p.waitForFunction(()=>g.input.move.x>.99&&!g.input.camera&&!!document.querySelector('#stick.engaged'))
    await send('touchMove',bar)
    await send('touchEnd')
    await empty()
    await record(p,60,[[30,right]])
    await send('touchStart',bar)
    await send('touchMove',back)
    await send('touchEnd')
    await empty()
    await send('touchStart',bar)
    // Move out of tower vision. A hidden hero inside tower range is
    // still targetable, even with no reveal timer.
    assert.ok(await p.evaluate(()=>{
      Object.assign(first,{y:50,hiddenUntil:200,revealed:0})
      return !g.canLock(first,'bar')
    }))
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    await p.evaluate(()=>{Object.assign(first,{y:54,hiddenUntil:0,revealed:200})})
    await p.waitForFunction(()=>g.canLock(first,'bar'))
    await send('touchEnd')
    await empty()
    // Contact with a second thumb cancels the pending selection. The
    // joystick must be available before the first finger lifts.
    const rect=await p.locator('#stick').boundingBox()
    const stick={x:rect.x+rect.width/2,y:rect.y+rect.height/2,id:2}
    const up={...stick,y:stick.y-30}
    await send('touchStart',bar)
    await send('touchStart',bar,stick)
    await send('touchMove',bar,up)
    await p.waitForFunction(()=>g.input.move.y<-.99)
    await send('touchEnd',bar)
    await empty()
    assert.ok(await p.evaluate(()=>g.input.move.y<-.99))
    await send('touchEnd')
  }
  await p.evaluate(()=>{
    g.settings.stickMode='fixed'
    Object.assign(first,{x:54,y:50})
    second.x=46
  })
  await p.waitForFunction(x=>Math.abs(bars.get(first).x-x)<3,a.x)
  // Another enemy replaces the touched hero before dispatch.
  const queued=await queuePress()
  await p.evaluate(()=>{first.x=46;second.x=54})
  await p.waitForFunction(x=>Math.abs(bars.get(second).x-x)<3,queued.x)
  await p.touchscreen.tap(queued.x,queued.y)
  assert.deepEqual(await state(),[5,5],'queued press follows the originally displayed hero')
  await p.evaluate(()=>g.lockTarget(null))
  const hidden=await queuePress()
  const lost=await p.evaluate(async()=>{
    const frame=()=>new Promise(requestAnimationFrame)
    Object.assign(first,{hiddenUntil:200,revealed:0})
    await frame();await frame()
    const lost=!g.canLock(first,'bar')
    Object.assign(first,{hiddenUntil:0,revealed:200})
    await frame();await frame()
    return lost&&g.canLock(first,'bar')
  })
  assert.ok(lost,'target must leave and reenter vision before dispatch')
  await p.touchscreen.tap(hidden.x,hidden.y)
  await empty()
  await p.evaluate(()=>{first.x=54;second.x=46})
  await p.waitForFunction(x=>Math.abs(bars.get(first).x-x)<3,a.x)
  if(c){
    const begin=async()=>{
      const {x,y}=await point()
      const finger={x,y,id:1}
      await send('touchStart',finger)
      return finger
    }
    const end=()=>send('touchEnd')
    // A second finger can select a hero while steering with the first.
    const rect=await p.locator('#stick').boundingBox()
    const stick={x:rect.x+rect.width/2,y:rect.y+rect.height/2,id:2}
    await send('touchStart',stick)
    stick.y-=30
    await send('touchMove',stick)
    await p.waitForFunction(()=>g.input.move.y<0)
    const {x,y}=await point()
    await send('touchStart',stick,{x,y,id:3})
    await end()
    assert.deepEqual(await state(),[5,5])
    await p.evaluate(()=>g.lockTarget(null))
    const touch=await begin()
    await p.evaluate(()=>{first.x=46;second.x=54})
    await p.waitForFunction(x=>Math.abs(bars.get(second).x-x)<3,touch.x)
    await end()
    assert.deepEqual(await state(),[5,5])
    await p.evaluate(()=>g.lockTarget(null))
    const down=await begin()
    await send('touchMove',{...down,x:down.x+50})
    await p.waitForFunction(()=>g.input.camera?.manualPan)
    await send('touchMove',down)
    await end()
    await empty()
    await p.waitForFunction(()=>!g.input.camera&&bars.get(first).x<innerWidth/2)
    await begin()
    await send('touchCancel')
    await empty()
    await begin()
    await p.waitForTimeout(400)
    await end()
    await empty()
    await begin()
    await p.evaluate(()=>first.life++)
    await end()
    await empty()
    await begin()
    await p.evaluate(()=>{first.hiddenUntil=200;first.revealed=0})
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
    await p.evaluate(()=>{first.hiddenUntil=0;first.revealed=200})
    await end()
    await empty()
  }
  for(const mode of ['wheel','off']){
    await p.evaluate(mode=>g.settings.cameraMovement=mode,mode)
    await tap()
    assert.deepEqual(await state(),[5,5],mode)
    await tap()
    await empty()
  }
  // The selected enemy is now farther away than the one on the right.
  // Resume combat and verify the projectile, not just the lock indicator.
  await p.evaluate(()=>{
    g.settings.cameraMovement='swipe'
    g.settings.stickMode=innerWidth===390?'visual':'follow'
    Object.assign(first,{x:46,y:54})
    Object.assign(second,{x:54,y:50})
  })
  await p.waitForFunction(()=>bars.get(first).x<innerWidth/2&&bars.get(second).x>innerWidth/2&&
    bars.get(first).y>bars.get(second).y)
  await p.evaluate(()=>{
    window.beforeHit=[first.hp,second.hp]
    window.live=true
  })
  await tap()
  await p.waitForFunction(()=>first.hp<beforeHit[0])
  assert.ok(await p.evaluate(()=>lock()===5&&window.struck===first&&second.hp===beforeHit[1]))
  await p.tap('#pause')
  await p.tap('.pauseMenu nav button:nth-child(3)')
  assert.equal(await p.isChecked(toggle),true)
  await p.tap('.pauseMenu nav button:last-child')
  assert.match(await p.innerText('.keyList'),/Enemy health bars/)
  await p.tap('.pauseMenu nav button:nth-child(3)')
  await p.tap(toggle)
  await p.tap('#resume')
  await empty()
  await tap()
  await empty()
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).tapHealthBars),false)
  assert.deepEqual(errors,[])
  console.log(width,height,'bar targeting, floating joystick, level badge, camera modes and live attack passed')
  await p.close()
}
async function run(){
  const browser=await launch()
  try{
    await check(browser,844,390)
    await check(browser,390,844)
  }finally{await browser.close()}
  if(process.env.WEBKIT!=='1'){
    const fallback=await launch.launchChrome({canvas:true})
    try{await check(fallback,740,320)}finally{await fallback.close()}
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
