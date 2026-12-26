// A mobile browser can expand and collapse its toolbars while both thumbs
// remain down. Use actual captured contacts and resize the live game view.
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height,mode,canvas=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:2})
  const errors=[]
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>errors.push(e.message))
  const cdp=await p.context().newCDPSession(p)
  const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const point=async(sel,id)=>{
    const b=await p.locator(sel).boundingBox()
    return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  await p.addInitScript(mode=>{
    window.addEventListener('resize',e=>{
      if(window.deferResize)e.stopImmediatePropagation()
    })
    const touchLayouts={portrait:{all:{stick:{x:.21,y:.79,size:85}}}}
    localStorage.setItem('hok.preferences',JSON.stringify({touchLayouts,stickMode:mode,holdSkillInfo:false}))
  },mode)
  if(canvas){
    // Feed only the resolution controller two bursts of slow draws.
    // Keep real pointer capture, simulation, and rendering underneath it.
    await p.route('**/mobile-resolution.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('function sample(now){',`
        function sample(now){
          now=window.clockMs=(window.clockMs||0)+(window.intervals?.shift()??16)
      `)
      await route.fulfill({response,body})
    })
    await p.route('**/canvas-actors.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('function setResolution(scale){',
        'function setResolution(scale){(window.scales??=[]).push(scale)')
      await route.fulfill({response,body})
    })
  }
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await p.tap('#play')
  await p.tap('.roster button:has-text("Arthur")')
  await p.evaluate(async()=>{
    const {Match}=await import('./game.js'),tick=Match.prototype.tick
    Match.prototype.tick=function(dt){
      if(!window.g){
        window.g=this
        this.bot=this.defend=()=>{}
        this.settings.autoBuy=false
        this.wave=Infinity
        Object.assign(this.player,{x:50,y:50,ranks:[1,1,1],level:4})
        window.casts=[]
        const cast=this.cast.bind(this)
        this.cast=(...args)=>{
          if(args[0]===this.player)casts.push(args[1])
          return cast(...args)
        }
      }
      tick.call(this,dt)
    }
  })
  await p.tap('.confirm button')
  await p.waitForFunction(()=>window.g?.time>.3)
  assert.equal(await p.evaluate(()=>g.settings.stickMode),mode)
  const resize=async(w,h)=>{
    await p.setViewportSize({width:w,height:h})
    await p.waitForFunction(([w,h])=>overlay.clientWidth===w&&overlay.clientHeight===h,[w,h])
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  }
  const stick=await point('#stick',1),skill=await point('.spell.s1',2)
  const right={...stick,x:stick.x+50},left={...stick,x:stick.x-32},aim={...skill,x:skill.x-25}
  // Insets can change with the viewport dimensions held constant.
  // Compare both active thumbs, then start again using the inset layout.
  const safeArea=async enabled=>p.evaluate(async enabled=>{
    const style=document.documentElement.style
    style.setProperty('--safe-insets',enabled?'12px 18px 18px 10px':'')
    style.setProperty('--safe-width',enabled?'calc(100vw - 28px)':'')
    style.setProperty('--safe-height',enabled?'calc(100dvh - 30px)':'')
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  },enabled)
  // A toolbar resize must not close the live score comparison or
  // redirect the score finger to Pause. Keep steering throughout.
  const scoreAt=await point('#score',2),stats={...scoreAt,y:scoreAt.y+54}
  const pair=()=>p.evaluate(()=>['score','pause'].map(id=>{
    const {left,top,width,height}=document.getElementById(id).getBoundingClientRect()
    return [left,top,width,height]
  }))
  const scoreHome=await pair()
  await send('touchStart',stick)
  await send('touchMove',right)
  await send('touchStart',right,scoreAt)
  await p.waitForSelector('#liveScore')
  await send('touchMove',right,stats)
  await p.waitForSelector('#liveScore.showValues')
  await p.evaluate(()=>window.dispatchEvent(new Event('resize')))
  assert.ok(await p.isVisible('#liveScore.showValues'))
  await resize(width,height+52)
  await safeArea(true)
  assert.deepEqual(await pair(),scoreHome)
  assert.ok(await p.isVisible('#liveScore.showValues'))
  assert.ok(await p.evaluate(()=>g.input.move.x>.9))
  await send('touchMove',right,scoreAt)
  await p.waitForSelector('#liveScore:not(.showValues)')
  await send('touchEnd',scoreAt)
  assert.ok(await p.isHidden('#liveScore'))
  assert.ok(await p.isHidden('dialog[open]'))
  assert.notDeepEqual(await pair(),scoreHome)
  await send('touchEnd')
  await safeArea(false)
  await resize(width,height)
  assert.deepEqual(await pair(),scoreHome)
  // The camera, quick signal and movement have independent owners.
  // A two-pixel nudge must never send the camera across the map.
  const mini=p.locator('#mini'),box=await mini.boundingBox()
  const scout=await point('#mini',2),nudge={...scout,x:scout.x+2}
  const mark={x:box.x+box.width*.43,y:box.y+box.height*.43,id:3}
  await send('touchStart',stick)
  await send('touchMove',right)
  await send('touchStart',right,scout)
  await p.waitForFunction(()=>g.input.camera&&g.input.move.x>.9)
  const camera=await p.evaluate(()=>g.input.camera)
  await resize(width,height+64)
  await safeArea(true)
  assert.deepEqual(await mini.boundingBox(),box)
  const plus=await p.locator('#expandMap').boundingBox()
  const shop=await p.locator('#shop').boundingBox()
  assert.ok(Math.abs(plus.x-box.x-box.width)<.1&&shop.y>=box.y+box.height)
  await send('touchMove',right,nudge)
  await p.waitForFunction(x=>g.input.camera?.x>x,camera.x)
  const moved=await p.evaluate(()=>g.input.camera)
  assert.ok(Math.abs(moved.x-camera.x-200/box.width)<.1&&moved.y===camera.y)
  const signal=await point('#expandMap',3)
  await send('touchStart',right,nudge,signal)
  await send('touchMove',right,nudge,mark)
  await p.waitForSelector('#quickSignals')
  const attackCall=p.locator('#quickSignals [data-quick=attack]')
  const callBox=await attackCall.boundingBox()
  await safeArea(false)
  assert.deepEqual(await attackCall.boundingBox(),callBox)
  await send('touchEnd',nudge)
  await p.waitForFunction(()=>!g.input.camera&&g.input.move.x>.9)
  await resize(width,height+32)
  await safeArea(true)
  assert.deepEqual(await mini.boundingBox(),box)
  await send('touchEnd',mark)
  await p.waitForFunction(()=>g.call&&g.input.move.x>.9)
  assert.ok(await p.evaluate(()=>Math.abs(g.call.x-43)<1&&Math.abs(g.call.y-43)<1))
  await send('touchEnd')
  const fresh=await mini.boundingBox()
  assert.ok(fresh.x>box.x&&fresh.y>box.y)
  if(width>height)assert.ok(fresh.width>box.width)
  await send('touchStart',await point('#mini',1))
  await safeArea(false)
  assert.deepEqual(await mini.boundingBox(),fresh)
  await send('touchCancel')
  await resize(width,height)
  assert.deepEqual(await mini.boundingBox(),box)
  assert.ok(await p.evaluate(()=>!g.input.camera&&!g.input.move.x))
  const circles=()=>p.evaluate(()=>['#stick','#cancelCast','#skillWheel'].map(sel=>{
    const {x,y,width,height}=document.querySelector(sel).getBoundingClientRect()
    return [x,y,width,height]
  }))
  await send('touchStart',stick)
  await send('touchMove',right)
  await send('touchStart',right,skill)
  await send('touchMove',right,aim)
  await p.waitForSelector('#cancelCast')
  const before=await circles()
  await safeArea(true)
  const pinned=await circles()
  // Converting a translated custom control to fixed coordinates can
  // round a fractional CSS pixel, as in the toolbar check below.
  for(const [i,rect] of before.entries())for(const [j,n] of rect.entries())
    assert.ok(Math.abs(n-pinned[i][j])<.1,'safe area moved the active wheels')
  await send('touchCancel')
  const insetStick=await point('#stick',1),insetSkill=await point('.spell.s1',2)
  assert.ok(Math.hypot(insetStick.x-stick.x,insetStick.y-stick.y)>3)
  await send('touchStart',insetSkill)
  await send('touchMove',{...insetSkill,x:insetSkill.x-25})
  await p.waitForSelector('#cancelCast')
  const nextCancel=(await circles())[1]
  assert.ok(Math.hypot(nextCancel[0]-before[1][0],nextCancel[1]-before[1][1])>3,
    'new aim should use the updated Cancel circle')
  await send('touchCancel')
  await safeArea(false)
  assert.deepEqual(await p.evaluate(()=>casts),[])
  await send('touchStart',stick)
  await send('touchMove',right)
  // Keep steering while a toolbar moves and the casting finger drifts
  // slightly along the outer edge of Cancel. A fresh cast must then
  // measure the new layout and allow a deliberate drag back onto the field.
  const cancel=p.locator('#cancelCast')
  await p.evaluate(delay=>g.settings.cancelDelay=delay,canvas?200:0)
  await send('touchStart',right,skill)
  await send('touchMove',right,aim)
  await cancel.waitFor({state:'visible'})
  const target=await cancel.boundingBox(),side=canvas?-1:1
  if(width<height){
    // The lane choices can arrive after the kill while both thumbs stay
    // down. The lower row of names and assists must clear the same circle.
    await p.evaluate(()=>{
      const victim=g.heroes[5]
      victim.shield=0
      for(const ally of g.heroes.slice(1,5))g.hurt(ally,victim,100)
      g.hurt(g.player,victim,1e6)
    })
    await p.waitForSelector('.assistHeads img:nth-child(4)')
    for(const summon of [false,true,false]){
      await p.evaluate(on=>g.player.summonUntil=on?g.time+10:0,summon)
      await p.waitForFunction(on=>document.querySelector('#summon').hidden!==on,summon)
      if(summon)await resize(width,height+64)
      const row=await p.locator('.defeatNotice small').boundingBox()
      assert.ok(row&&row.y+row.height<target.y,'assists cover Cancel')
      assert.deepEqual(await cancel.boundingBox(),target)
      assert.ok(await p.evaluate(()=>g.input.move.x>.9&&g.input.aiming&&!casts.length))
      if(summon)await resize(width,height)
    }
  }
  const rim=await point('#cancelCast',2)
  rim.x+=side*target.width*.485
  await send('touchMove',right,rim)
  await p.waitForSelector('#cancelCast:is(.waiting,.active)')
  await resize(width,height+side*64)
  await p.waitForFunction(()=>g.input.cancel)
  assert.deepEqual(await cancel.boundingBox(),target)
  const drift={...rim,x:rim.x+side*2}
  await send('touchMove',right,drift)
  await send('touchEnd',drift)
  await p.waitForFunction(()=>!g.input.aiming)
  assert.deepEqual(await p.evaluate(()=>[casts.length,g.input.cancel,g.input.move.x]),[0,false,1])
  const next=await point('.spell.s1',2)
  await send('touchStart',right,next)
  await send('touchMove',right,{...next,x:next.x-25})
  await cancel.waitFor({state:'visible'})
  const updated=await cancel.boundingBox()
  assert.ok(Math.abs(updated.x-target.x)>1,'new gesture uses the latest layout')
  await send('touchMove',right,await point('#cancelCast',2))
  await p.waitForFunction(()=>g.input.cancel)
  await send('touchMove',right,aim)
  await p.waitForFunction(()=>!g.input.cancel)
  await p.waitForFunction(()=>g.input.move.x>.9&&g.input.aiming&&!document.querySelector('#skillWheel').hidden)
  if(canvas){
    const snapshot=()=>p.evaluate(()=>{
      const wheel=document.querySelector('#skillWheel')
      const {x,y,width,height}=wheel.getBoundingClientRect()
      const controls=['#score','#cancelCast','#stick','.spell.s1'].map(selector=>{
        const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect()
        return [x,y,width,height]
      })
      return [overlay.width,overlay.height,x,y,width,height,wheel.firstElementChild.style.transform,
        g.input.move.x,g.input.move.y,g.input.aiming,g.input.cancel,casts.length,controls]
    })
    const active=await snapshot()
    // Keep both fingers down through the faster response to a sustained
    // stall, then exercise alternating heavy and light frames separately.
    await p.evaluate(()=>{window.intervals=[300,60,55,59,51]})
    await p.waitForFunction(()=>!window.intervals.length)
    assert.deepEqual(await p.evaluate(()=>window.scales),[.8])
    assert.deepEqual(await snapshot(),active)
    await p.evaluate(()=>{
      const burst=Array.from({length:4},()=>[16,33,33,33]).flat()
      window.intervals=[300,...burst]
    })
    await p.waitForFunction(()=>!window.intervals.length)
    assert.deepEqual(await p.evaluate(()=>window.scales),[.8,2/3])
    assert.deepEqual(await snapshot(),active)
  }
  // Move just outside Cancel. A queued move can run after the browser
  // updates innerHeight but before it delivers the resize notification.
  const outside=await point('#cancelCast',2)
  outside.x+=side*updated.width*.68
  await send('touchMove',right,outside)
  // Some toolbar animations report the same geometry several times.
  // Neither the current gesture nor the drawing buffer should reset.
  assert.deepEqual(await p.evaluate(()=>{
    const changes=new MutationObserver(()=>{})
    changes.observe(overlay,{attributeFilter:['width','height']})
    for(let i=0;i<3;i++)window.dispatchEvent(new Event('resize'))
    const count=changes.takeRecords().length
    changes.disconnect()
    return [count,g.input.move.x,g.input.aiming,document.querySelector('#skillWheel').hidden]
  }),[0,1,true,false])
  const original=await p.locator('#stick').boundingBox()
  for(const h of [height,height+32]){
    await resize(width,h)
    assert.deepEqual(await cancel.boundingBox(),updated)
    const current=await p.locator('#stick').boundingBox()
    for(const key of ['x','y','width','height'])assert.ok(Math.abs(current[key]-original[key])<.1,key)
    assert.ok(await p.evaluate(()=>g.input.move.x>.9&&g.input.aiming&&g.input.preview&&!casts.length))
  }
  outside.x+=side*2
  await send('touchMove',left,outside)
  await p.waitForFunction(()=>g.input.move.x<-.9)
  await send('touchEnd',outside)
  await p.waitForFunction(()=>g.player.whirlUntil>g.time&&g.input.move.x<-.9)
  await send('touchEnd')
  await p.waitForFunction(()=>!g.input.move.x&&!g.input.aiming)
  assert.deepEqual(await p.evaluate(()=>casts),[1])
  const settled=await point('#stick',1)
  assert.ok(settled.y>stick.y+5,'stick returns to the new layout after release')
  // A held attack has no joystick to keep it alive. A rotation should
  // still clear it and the ensuing physical lift must not fire it again.
  const attack=await point('#attack',1),compare=await point('#score',2)
  await send('touchStart',attack)
  await p.waitForFunction(()=>g.input.attack)
  await send('touchStart',attack,compare)
  await p.waitForSelector('#liveScore')
  await resize(width,height)
  assert.ok(await p.evaluate(()=>g.input.attack))
  assert.ok(await p.isVisible('#liveScore'))
  await resize(height,width)
  await p.waitForFunction(()=>!g.input.attack)
  assert.ok(await p.isHidden('#liveScore'))
  await send('touchEnd')
  assert.ok(await p.isHidden('dialog[open]'))
  assert.ok(await p.evaluate(()=>!g.input.attack&&!g.input.move.x&&!g.input.aiming))
  if(canvas){
    // The full map shrinks with the toolbar. A lift below the new map
    // still lies inside the old rectangle and must not issue a command.
    const map=p.locator('#signalMap canvas'),hint=p.locator('#signalMap small')
    for(const route of [true,false]){
      await resize(width,height)
      await p.tap('#expandMap')
      if(route)await p.tap('[data-map-tab=route]')
      await map.waitFor()
      const old=await map.boundingBox()
      await p.evaluate(()=>{window.priorCall=g.call})
      await send('touchStart',await point('#signalMap canvas',1))
      await resize(width,height-70)
      const current=await map.boundingBox()
      const outside={id:1,x:current.x+current.width/2,y:current.y+current.height+16}
      assert.ok(outside.y<old.y+old.height)
      await send('touchMove',outside)
      await send('touchEnd')
      assert.ok(await map.isVisible())
      assert.match(await hint.textContent(),/Map moved/)
      assert.ok(await p.evaluate(()=>!g.input.order&&(!g.call||g.call===priorCall)))

      // A fresh press uses the new geometry. A redundant resize notification
      // must not cancel this one.
      const [x,y]=route?[.32,.68]:[.43,.43]
      await send('touchStart',{id:1,x:current.x+current.width*x,y:current.y+current.height*y})
      await p.evaluate(()=>window.dispatchEvent(new Event('resize')))
      await send('touchEnd')
      assert.ok(await map.isHidden())
      const goal=await p.evaluate(route=>route?g.input.order?.goal:{x:g.call?.x,y:g.call?.y},route)
      assert.ok(goal&&Math.hypot(goal.x-x*100,goal.y-y*100)<1)
      if(route)await p.keyboard.press('x')
    }
  }
  if(width===740){
    // On this compact layout the offer overlaps its old position after
    // rotation. Both native clicks and secondary lifts can still hit it.
    const inventory=()=>p.evaluate(()=>g.player.bag.length)
    const offer=await point('#quick',1)
    await send('touchStart',offer)
    await resize(width,height)
    assert.ok(await p.evaluate(({x,y})=>document.querySelector('#quick').contains(document.elementFromPoint(x,y)),offer))
    await send('touchEnd')
    assert.equal(await inventory(),0)

    // Delay the window notification until after the old lift. The new
    // orientation is already visible and can accept a fresh press.
    const first=await point('#stick',1),second=await point('#quick',2)
    await send('touchStart',first)
    await send('touchStart',first,second)
    const pixels=await p.evaluate(()=>{window.deferResize=true;return overlay.width})
    await resize(height,width)
    assert.equal(await p.evaluate(()=>overlay.width),pixels)
    await send('touchEnd',second)
    assert.equal(await inventory(),0)
    assert.notEqual(await p.evaluate(()=>overlay.width),pixels)
    const fresh=await point('#quick',3)
    await send('touchStart',first,fresh)
    await p.evaluate(()=>{window.deferResize=false;window.dispatchEvent(new Event('resize'))})
    await send('touchEnd',fresh)
    await send('touchEnd')
    assert.equal(await inventory(),1)

    // Reverse the order too. A fresh attack can start on the new layout
    // before the old steering thumb has lifted or resize has fired.
    const old=await point('#stick',1),moving={...old,x:old.x+32}
    await send('touchStart',old)
    await send('touchMove',moving)
    await p.waitForFunction(()=>g.input.move.x>.9)
    await p.evaluate(()=>window.deferResize=true)
    await resize(width,height)
    const press=await point('#attack',2)
    await send('touchStart',moving,press)
    await p.waitForFunction(()=>g.input.attack&&!g.input.move.x)
    await p.evaluate(()=>{window.deferResize=false;window.dispatchEvent(new Event('resize'))})
    await send('touchEnd',moving)
    assert.ok(await p.evaluate(()=>g.input.attack&&!g.input.move.x))
    await send('touchEnd')
    await p.waitForFunction(()=>!g.input.attack)
  }
  assert.deepEqual(errors,[])
  console.log(width,height,mode,canvas?'Canvas':'WebGL','live score, scouting, signals, steering, Cancel, aim, release, attack and rotation OK')
  await p.close()
}
async function run(){
  const browser=await launchChrome()
  try{
    for(const [w,h,mode] of [[740,320,'fixed'],[390,844,'follow'],[320,568,'visual']])await check(browser,w,h,mode)
  }finally{await browser.close()}
  const fallback=await launchChrome({canvas:true})
  try{await check(fallback,844,390,'fixed',true)}
  finally{await fallback.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
