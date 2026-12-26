// Tap a second attack button while steering and continuously holding Attack.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height,touch){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?3:1})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(15000)
  await page.route('**/target-rings.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('function place(marker,hidden,visible,player,shielded,spectator){',
      '$& window.rings=[marker?.target.kind,marker?.engagement?.target.kind]')
    await route.fulfill({response,body})
  })
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        Object.assign(g.settings,{autoAttack:false,chaseWhenMove:false})
        const hero=g.heroes[5]
        Object.assign(hero,{x:55,y:50,revealed:100})
        const creep=g.add(1,'minion',{x:51,y:49},4000,10,2)
        Object.assign(creep,{skin:'warrior1',stun:100})
        const tower=g.defenses.find(d=>d.team&&d.tier===3)
        Object.assign(tower,{x:51,y:51})
        window.prepare=([preciseAttack,precisionCast,slideAttack=true])=>{
          Object.assign(g.settings,{preciseAttack,precisionCast,slideAttack})
          syncButtons()
          hero.hp=hero.max
          Object.assign(p,{x:50,y:50,next:g.time+.18,busy:0,lastStrike:null})
          if(!g.lockHero(hero))throw Error('Could not acquire the nearby hero')
        }
        window.advance=n=>{
          frame(last+n*1000/tickRate)
          return {held:g.input.attackMode,move:g.input.move.x,x:p.x,locked:g.lockedTarget()===hero,
            wheel:!document.querySelector('#skillWheel').hidden,pending:g.input.precision?.pending,rings:window.rings,
            reserved:g.input.bufferedAttack?.target.kind,hit:p.lastStrike?.target.kind,
            hp:{hero:hero.hp,minion:creep.hp,tower:tower.hp}}
        }
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  const press=selector=>touch?page.tap(selector):page.click(selector)
  await press('#play')
  await press('.roster button:has-text("Hou Yi")')
  await press('.confirm button')
  await page.waitForFunction(()=>window.advance)
  const advance=n=>page.evaluate(n=>advance(n),n)
  const send=touch&&await sendTouch(page)
  async function center(selector,id){
    const b=await page.locator(selector).boundingBox()
    return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  // Chrome can coalesce touch moves. Wait for the captured event
  // before advancing the virtual combat clock.
  async function moveThumb(...points){
    await page.evaluate(()=>window.thumbMoved=false)
    await send('touchMove',...points)
    await page.waitForFunction(()=>window.thumbMoved)
  }
  // Chrome can acknowledge touchCancel before delivering pointercancel
  // for both thumbs. Wait for the events before advancing the frozen clock.
  async function cancelTouches(){
    await send('touchCancel')
    await page.waitForFunction(()=>!window.activeTouches.size)
  }
  if(touch){
    await page.evaluate(()=>{
      const ids=window.activeTouches=new Set()
      window.addEventListener('pointerdown',e=>ids.add(e.pointerId),true)
      for(const type of ['pointerup','pointercancel'])
        window.addEventListener(type,e=>ids.delete(e.pointerId),true)
      document.addEventListener('pointermove',e=>{
        if(e.target.closest('#attack,.aux'))window.thumbMoved=true
      })
    })
    const stick=await center('#stick',1),left={...stick,x:stick.x-32}
    const basic=await center('#attack',2),minion=await center('#lastHit',2),tower=await center('#attackTower',2)
    // Attack lands second. The filter can lift before either press is
    // sampled, or after its swing was reserved on the previous tick.
    for(const timing of ['both','earlyLift','reserved'])for(const [mode,aux] of [['minion',minion],['tower',tower]]){
      await page.evaluate(()=>prepare(['off','tap']))
      const other={...basic,id:3}
      await send('touchStart',stick)
      await send('touchMove',left)
      await send('touchStart',left,aux)
      if(timing==='reserved')assert.equal((await advance(1)).reserved,mode)
      await send('touchStart',left,aux,other)
      if(timing==='both'){
        const both=await advance(1)
        assert.equal(both.held,mode)
        assert.equal(both.reserved,mode)
      }
      await send('touchEnd',aux)
      const early=await advance(1)
      assert.equal(early.held,'basic')
      assert.equal(await page.locator('#combat .held').getAttribute('id'),'attack')
      assert.equal(early.reserved,mode,timing)
      const swing=await advance(5)
      assert.equal(swing.hit,mode)
      assert.ok(swing.move<0&&swing.locked)
      await send('touchEnd')
      for(let i=0;i<3;i++)await advance(6)
    }
    // Keep Last Hit down while the original Attack finger slides to
    // Tower. The new filter must last through the reserved swing.
    await page.evaluate(()=>prepare(['off','tap']))
    const helmet={...minion,id:3}
    await send('touchStart',basic)
    await send('touchStart',basic,helmet)
    assert.equal((await advance(1)).reserved,'minion')
    await moveThumb(tower,helmet)
    const switched=await advance(1)
    assert.equal(switched.held,'tower')
    assert.equal(switched.reserved,'tower')
    assert.equal(await page.locator('#combat .held').getAttribute('id'),'attackTower')
    const hit=await advance(5)
    assert.ok(hit.locked&&hit.hit==='tower')
    await send('touchEnd',tower)
    assert.equal((await advance(1)).held,'minion')
    await send('touchEnd')
    for(let i=0;i<3;i++)await advance(6)
    for(const enabled of [false,true]){
      await page.evaluate(on=>prepare(['off','tap',on]),enabled)
      await send('touchStart',stick)
      await send('touchMove',left)
      await send('touchStart',left,basic)
      assert.equal((await advance(1)).reserved,'hero')
      await moveThumb(left,minion)
      const slide=await advance(1)
      assert.equal(slide.held,enabled?'minion':'basic')
      assert.equal(slide.reserved,enabled?'minion':'hero')
      assert.ok(slide.move<0&&slide.locked&&!slide.wheel)
      if(enabled){
        assert.equal(await page.locator('#combat.slideAttack .held').getAttribute('id'),'lastHit')
        // No button under this contact. Keep the selected attack.
        await moveThumb(left,{...minion,x:width/2,y:height/2})
        assert.equal((await advance(1)).held,'minion')
        await moveThumb(left,tower)
        const next=await advance(1)
        assert.equal(next.held,'tower')
        assert.equal(next.reserved,'tower')
        assert.deepEqual(next.rings,['hero','tower'])
      }
      await send('touchEnd',enabled?tower:minion)
      const swing=await advance(6)
      assert.equal(swing.hit,enabled?'tower':'hero')
      assert.ok(swing.move<0&&swing.locked&&!swing.held)
      await send('touchEnd')
      for(let i=0;i<3;i++)await advance(6)
    }
    async function releaseAndCheck(down,target){
      await send('touchEnd')
      const swing=await advance(7)
      assert.equal(swing.hit,target)
      assert.ok(!swing.held&&swing.locked)
      // Let the projectile arrive before resetting the hero's health.
      await advance(6)
      await advance(6)
      const after=await advance(6)
      assert.ok(after.hp[target]<down.hp[target])
      if(target!=='hero')assert.equal(after.hp.hero,down.hp.hero)
    }
    // Stop just outside Last Hit. A rounded lift must keep the hero
    // attack, while a real final slide can still redirect the swing.
    const boundary=minion.x+(await page.locator('#lastHit').boundingBox()).width*.42
    for(const [delta,target] of [[.3,'hero'],[2,'minion']]){
      await page.evaluate(()=>prepare(['off','tap']))
      await send('touchStart',basic)
      await moveThumb({...minion,x:boundary+.2})
      const down=await advance(1)
      assert.equal(down.held,'basic')
      await page.evaluate(x=>window.addEventListener('pointerup',e=>{
        Object.defineProperty(e,'clientX',{value:x})
      },{once:true,capture:true}),boundary-delta)
      await releaseAndCheck(down,target)
    }
    // Slide back to Basic while waiting for the swing. A system
    // interruption must discard every pending edge for that contact.
    await page.evaluate(()=>prepare(['off','tap']))
    await send('touchStart',minion)
    assert.equal((await advance(1)).reserved,'minion')
    await moveThumb(basic)
    assert.equal((await advance(1)).reserved,'hero')
    await moveThumb(tower)
    await cancelTouches()
    const canceled=await advance(7)
    assert.ok(!canceled.held&&!canceled.hit&&!canceled.reserved)
    const resize=async size=>{
      await page.setViewportSize(size)
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    }
    // Chrome can send a primary touch just inside a circular button to
    // the field. Exercise the right and bottom rims at a fractional size.
    if(width<height){
      await resize({width:320,height:568})
      const rim=await center('#attackTower',2)
      const box=await page.locator('#attackTower').boundingBox()
      for(const point of [{...rim,x:box.x+box.width-.55},{...rim,y:box.y+box.height-.55}]){
        await page.evaluate(()=>prepare(['off','tap']))
        await send('touchStart',point)
        const down=await advance(1)
        assert.equal(down.held,'tower')
        await releaseAndCheck(down,'tower')
      }
    }
    // Park the thumb where Last Hit will appear after a toolbar resize.
    // A tiny adjustment before lifting must keep the original hero attack.
    const short={width,height:height-64}
    await resize(short)
    const parked=await center('#lastHit',2)
    for(const distance of [3,9]){
      await resize({width,height})
      await page.evaluate(()=>prepare(['off','tap']))
      await send('touchStart',basic)
      await moveThumb(parked)
      assert.equal((await advance(1)).held,'basic')
      await resize(short)
      assert.deepEqual(await center('#lastHit',2),parked)
      // Once the button has moved under the thumb, continuing the
      // slide by 8px must still work through duplicate notifications.
      for(let dx=3;dx<=distance;dx+=3){
        await page.evaluate(()=>window.dispatchEvent(new Event('resize')))
        await moveThumb({...parked,x:parked.x+dx})
      }
      await send('touchEnd')
      const afterResize=await advance(6)
      assert.equal(afterResize.hit,distance===3?'hero':'minion')
      assert.equal(afterResize.held,null)
      for(let i=0;i<3;i++)await advance(6)
    }
    await resize({width,height})
    // Follow Last Hit in small steps. Some browsers report the same
    // viewport repeatedly, others animate the toolbar a pixel at a time.
    for(const shrinking of [false,true]){
      await page.evaluate(()=>prepare(['off','tap']))
      await send('touchStart',stick)
      await send('touchMove',left)
      await send('touchStart',left,basic)
      assert.equal((await advance(1)).reserved,'hero')
      const steps=Math.ceil(Math.hypot(basic.x-minion.x,basic.y-minion.y)/3)
      let thumb=basic
      for(let i=1;i<=steps;i++){
        if(shrinking)await resize({width,height:height-i})
        else await page.evaluate(()=>window.dispatchEvent(new Event('resize')))
        const end=await center('#lastHit',2)
        thumb={id:2,x:basic.x+(end.x-basic.x)*i/steps,y:basic.y+(end.y-basic.y)*i/steps}
        await moveThumb(left,thumb)
      }
      const slide=await advance(1)
      assert.equal(slide.held,'minion')
      assert.equal(slide.reserved,'minion')
      assert.ok(slide.move<0&&slide.locked)
      await send('touchEnd',thumb)
      const swing=await advance(6)
      assert.equal(swing.hit,'minion')
      assert.ok(swing.move<0&&swing.locked&&!swing.held)
      await send('touchEnd')
      await resize({width,height})
      for(let i=0;i<3;i++)await advance(6)
    }
    console.log('Two-thumb attack switching and cancellation passed',width,height)
  }
  const cases=[['off','tap']]
  if(touch)cases.push(['precise','tap'],['fan','tap'],['precise','adaptive'],['fan','lift'],
    ['precise','lift',true],['fan','tap',true],['precise','adaptive',true])
  for(const [precise,cast,drag=false] of cases){
    for(const [mode,button,key] of [['minion','#lastHit','z'],['tower','#attackTower','c']]){
      await page.evaluate(options=>prepare(options),[precise,cast])
      if(touch){
        const stick=await center('#stick',1),left={...stick,x:stick.x-32}
        const attack=await center('#attack',2),aux=await center(button,3)
        await send('touchStart',stick)
        await send('touchMove',left)
        await send('touchStart',left,attack)
        if(drag){
          // Aim past both auxiliary targets at the locked hero.
          attack.x+=await page.locator('#attack').evaluate(el=>el.clientWidth*.24)
          await moveThumb(left,attack)
        }
        // Last Hit starts and ends before Attack gets its first tick.
        // Tower arrives one tick later and stays down for a step.
        if(mode==='tower')await advance(1)
        await send('touchStart',left,attack,aux)
        if(mode==='tower')await advance(1)
        await send('touchEnd',aux)
      }else{
        await page.keyboard.down('a')
        await page.keyboard.down('Space')
        await advance(1)
        await page.keyboard.press(key)
      }
      const early=await advance(2)
      assert.ok(early.move<0&&early.x<50,JSON.stringify(early))
      assert.equal(early.held,drag||cast!=='tap'?null:'basic')
      assert.equal(early.wheel,drag)
      assert.equal(early.pending,drag?false:cast==='tap'?undefined:true)
      assert.equal(early.reserved,mode,[precise,cast,drag,mode].join(' '))
      const swing=await advance(5)
      assert.equal(swing.hit,mode)
      for(const state of [early,swing])assert.deepEqual(state.rings,['hero',mode],
        JSON.stringify({precise,cast,drag,mode,width,state}))
      await advance(8)
      const after=await advance(8)
      assert.equal(after.held,drag||cast==='lift'?null:'basic')
      assert.equal(after.wheel,drag)
      assert.ok(after.locked)
      assert.ok(after.move<0)
      assert.ok(after.hp[mode]<early.hp[mode])
      assert.equal(after.hp.hero,early.hp.hero)
      // End an unfinished drag independently of the swing it just directed.
      if(touch){
        if(drag||cast==='lift')await cancelTouches()
        else await send('touchEnd')
      }else{
        await page.keyboard.up('Space')
        await page.keyboard.up('a')
      }
      const released=await advance(1)
      assert.equal(released.held,null)
      assert.equal(released.wheel,false)
      assert.equal(released.pending,undefined)
      assert.equal(released.move,0)
    }
  }
  assert.deepEqual(errors,[])
  console.log('Held Attack and steering with Last Hit and Tower passed',width,height)
  await page.close()
}

async function run(){
  const browser=await launch()
  try{
    await check(browser,1280,720,false)
    await check(browser,844,390,true)
    await check(browser,390,844,true)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
