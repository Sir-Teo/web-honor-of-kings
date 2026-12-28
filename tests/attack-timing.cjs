const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const webgl=process.env.WEBGL==='1'
const labels={windup:'Attack windup',move:'Move between attacks',tap:'Tap to queue',queued:'Attack queued'}

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  const errors=[]
  page.setDefaultTimeout(webgl?45000:15000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  // Canvas may show a portrait for the distant team until its actors
  // stream in. Keep the simulation stopped while preparing captures.
  if(process.env.CAPTURE&&!webgl)await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn')
    await route.fulfill({response,body})
  })
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.time=120
        g.until=0
        g.settings.autoAttack=false
        Object.assign(p,{x:50,y:50})
        window.foe=Object.assign(g.heroes[5],{x:56,y:48,revealed:g.time+100})
        window.advance=n=>{
          while(n>6){frame(last+200);n-=6}
          frame(last+n*1000/30)
        }
      }`)
    await route.fulfill({response,body})
  })
  const capture=async phase=>{
    if(process.env.CAPTURE)await page.screenshot({path:'.work/attack-timing-'+(webgl?'3d-':'')+phase+'-'+width+'.png'})
  }
  const press=s=>touch?page.tap(s):page.click(s)
  const attack=()=>touch?press('#attack'):page.keyboard.press('Space')
  // Compare both the visible phase and its accessible text on the same
  // draw, including transitions that fall between normal HUD refreshes.
  const step=async (ticks,phase=null)=>{
    const state=await page.evaluate(n=>{
      advance(n)
      const b=document.querySelector('#attack'),u=game.player
      return {phase:b.getAttribute('data-attack-timing'),hint:b.getAttribute('aria-description')||'',
        time:game.time,start:u.attackAt,ready:u.next,queued:game.input.bufferedAttack?.target===foe}
    },ticks)
    assert.equal(state.phase,phase,JSON.stringify(state))
    for(const [key,text] of Object.entries(labels))assert.equal(state.hint.includes(text),key===phase,JSON.stringify(state))
    return state
  }
  // Read the actual action lock and reuse the simulation's readiness
  // boundary. The tap gets sampled on the tick after the input event.
  const deadlines=()=>page.evaluate(async()=>{
    const {swingWalkStart}=await import('./attack-motion.js')
    const {basicReady,attackBuffer}=await import('./attack-speed.js')
    const u=game.player,t=game.time
    const ticks=at=>Math.ceil((at-t-1e-8)*30)
    let tap=0
    while(tap<90&&!basicReady(u,t+(tap+1)/30+attackBuffer))tap++
    return {move:ticks(swingWalkStart(u)),tap,ready:ticks(u.next)}
  })
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Hou Yi")')
    await press('.confirm button')
    await page.waitForFunction(()=>!!window.advance)
    assert.equal(await page.locator('canvas[data-layer="ground"]').count(),Number(webgl))
    assert.equal(await page.evaluate(()=>game.settings.attackTiming),true)
    await step(2)
    if(process.env.CAPTURE&&!webgl)await page.waitForFunction(()=>{
      advance(0)
      return drawn.has(game.player)&&drawn.has(foe)
    })
    await attack()
    const first=await step(1,'windup')
    const {move,tap,ready}=await deadlines()
    assert.ok(move>1&&tap>move&&ready>tap+1)
    await step(move-1,'windup')
    await capture('windup')
    await step(1,'move')
    await page.evaluate(()=>game.settings.attackTiming=false)
    await step(0)
    await page.evaluate(()=>game.settings.attackTiming=true)
    await step(tap-move-1,'move')
    const portrait=page.locator('#portraits button:first-child')
    const sword=()=>portrait.evaluate(b=>b.hasAttribute('data-attack-ready'))
    assert.equal(await sword(),false)
    await capture('move')
    await step(1,'tap')
    assert.equal(await sword(),true)
    assert.match(await portrait.getAttribute('title'),/^Lock and attack /)
    await capture('tap')
    await attack()
    assert.ok((await step(1,'queued')).queued)
    await capture('queued')
    const waiting=await step(ready-tap-2,'queued')
    assert.equal(waiting.start,first.start)
    const second=await step(1,'windup')
    assert.equal(second.queued,false)
    assert.equal(second.start,second.time)
    assert.ok(second.start>=first.ready-1e-8)
    // A tap on the same meter boundary must queue the named enemy,
    // including the tick between receiving the event and sampling it.
    const next=await deadlines()
    await step(next.tap,'tap')
    assert.equal(await sword(),true)
    await page.evaluate(()=>{game.settings.attackTiming=false})
    await step(0)
    assert.equal(await sword(),false)
    await page.evaluate(()=>{game.settings.attackTiming=true;foe.x=64})
    await step(0,'tap')
    assert.equal(await sword(),false)
    assert.match(await portrait.getAttribute('title'),/^Lock /)
    await page.evaluate(()=>{foe.x=56})
    await step(0,'tap')
    assert.equal(await sword(),true)
    await press('#portraits button:first-child')
    assert.ok((await step(1,'queued')).queued)
    assert.equal(await sword(),false)
    assert.match(await portrait.getAttribute('title'),/^Unlock /)
    const third=await step(next.ready-next.tap-1,'windup')
    assert.equal(third.start,third.time)
    assert.ok(third.start>=second.ready-1e-8)
    // No further input. Let recovery end and verify that the next
    // windup cannot leave a stale cue on the death screen.
    await step((await deadlines()).ready)
    // A visible runner can escape before the next swing. Check the
    // portrait, reservation and actual cancellation on separate ticks.
    await page.evaluate(()=>{
      const u=game.player
      game.lockTarget(null)
      u.y=foe.y=48
      foe.x=u.x+u.range-.32-.45
      game.walkSpeed=()=>4.5
      game.bot=h=>{if(h===foe)game.walk(foe,{x:1,y:0},1/30)}
      advance(3)
      u.next=game.time+5/30
      game.settings.leadAim=true
    })
    await step(0,'tap')
    assert.match(await portrait.getAttribute('title'),/Enemy leaving range/)
    assert.ok(await portrait.evaluate(b=>b.hasAttribute('data-range-risk')))
    await capture('runner')
    await press('#portraits button:first-child')
    const warning=await step(0,'queued')
    assert.match(warning.hint,/Enemy leaving range/)
    const risk=()=>page.locator('#attack').evaluate(b=>b.hasAttribute('data-swing-risk'))
    assert.ok(await risk())
    await capture('escape')
    await page.evaluate(()=>game.settings.leadAim=false)
    await step(0,'queued')
    assert.equal(await risk(),false)
    await page.evaluate(()=>game.settings.leadAim=true)
    assert.match((await step(2,'queued')).hint,/Enemy leaving range/)
    const lost=await step(1,'tap')
    assert.equal(lost.queued,false)
    assert.equal(await risk(),false)
    assert.equal(await page.evaluate(()=>game.pursuitHint?.text),'Out of range · Attack canceled')
    // The archer is under a tower with minion cover. An approaching
    // hero steps inside the circle between the release and impact.
    await page.evaluate(()=>{
      const u=game.player
      game.lockTarget(null)
      game.bot=()=>{}
      advance(40)
      window.tower=game.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
      Object.assign(tower,{x:u.x+4.2-Math.sqrt(tower.range**2-4),y:46})
      tower.focus=Object.assign(game.add(0,'minion',{x:tower.x+2,y:45},4000,0,0),
        {skin:'warrior0',lane:1,speed:0})
      foe.x=u.x+5.5+.45
      game.bot=h=>{if(h===foe)game.walk(foe,{x:-1,y:0},1/30)}
      advance(3)
      u.next=game.time+5/30
      game.settings.leadAim=false
    })
    const towerRisk=()=>page.locator('#attack').getAttribute('data-tower-risk')
    await step(0,'tap')
    assert.equal(await towerRisk(),null)
    assert.equal(await portrait.getAttribute('data-tower-risk'),null)
    await page.evaluate(()=>game.settings.leadAim=true)
    const danger=await step(0,'tap')
    assert.match(danger.hint,/Draws tower fire/)
    assert.equal(await portrait.getAttribute('data-tower-risk'),'Draws tower fire')
    await capture('crossing')
    await press('#portraits button:first-child')
    assert.match((await step(0,'queued')).hint,/Draws tower fire/)
    await capture('tower')
    await page.evaluate(()=>game.settings.leadAim=false)
    await step(0,'queued')
    assert.equal(await towerRisk(),null)
    await page.evaluate(()=>game.settings.leadAim=true)
    await step(0,'queued')
    assert.equal(await towerRisk(),'Draws tower fire')
    await step(5,'windup')
    assert.ok(await page.evaluate(()=>tower.focus!==game.player))
    await step((await deadlines()).ready)
    assert.ok(await page.evaluate(()=>tower.focus===game.player))
    await page.evaluate(()=>{
      game.bot=()=>{}
      delete game.walkSpeed
      foe.x=56
      advance(2)
    })
    await attack()
    await step(1,'windup')
    assert.equal(await page.evaluate(()=>{game.hurt(foe,game.player,1e6,false,true);return game.player.hp}),0)
    await step(1)
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas','attack timing, queue, moving target and tower warnings, recovery and defeat passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[740,320]]:[[1280,720],[740,320],[320,568]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
