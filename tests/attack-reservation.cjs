// Keep the virtual clock still between taps so two commands can arrive
// on the same tick, including when the browser paints in between them.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const webgl=process.env.WEBGL==='1'
const ids={basic:'attack',minion:'lastHit',tower:'attackTower'}
const keys={basic:'Space',minion:'z',tower:'c'}
const hints={basic:'Attack queued',minion:'Last Hit queued',tower:'Tower attack queued'}

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  page.setDefaultTimeout(webgl?45000:15000)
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
        Object.assign(g.settings,{autoAttack:false,chaseWhenMove:false})
        Object.assign(p,{x:54,y:46})
        window.foe=Object.assign(g.heroes[5],{x:60,y:49,revealed:500})
        window.creep=Object.assign(g.add(1,'minion',{x:52,y:41},4000,10,2),{skin:'warrior1'})
        window.tower=g.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
        tower.focus=Object.assign(g.add(0,'minion',{x:58,y:44},4000,10,2),{skin:'warrior1'})
        tower.next=g.time+.9
        window.prepare=(delay=.16)=>Object.assign(p,{attackAt:g.time-.6,swing:0,next:g.time+delay,busy:0,lastStrike:null})
        window.advance=n=>frame(last+n*1000/tickRate)
      }`)
    await route.fulfill({response,body})
  })
  const press=s=>touch?page.tap(s):page.click(s)
  const tap=mode=>touch?press('#'+ids[mode]):page.keyboard.press(keys[mode])
  const step=async(n,mode)=>{
    const state=await page.evaluate(({n,ids})=>{
      advance(n)
      const output={marks:[],checks:[],hints:[],phase:document.querySelector('#attack').dataset.attackTiming}
      for(const [name,id] of Object.entries(ids)){
        const b=document.getElementById(id)
        if(b.hasAttribute('data-swing-queued'))output.marks.push(name)
        if(getComputedStyle(b.querySelector('b'),'::before').content==='""')output.checks.push(name)
        const hint=b.getAttribute('aria-description')||''
        if(/queued/i.test(hint))output.hints.push([name,hint])
      }
      const targets={basic:foe,minion:creep,tower}
      const key=v=>Object.keys(targets).find(k=>targets[k]===v)
      output.queued=key(game.input.bufferedAttack?.target)
      output.strike=key(game.player.lastStrike?.target)
      return output
    },{n,ids})
    const expected=mode?[mode]:[],detail=JSON.stringify(state)
    assert.equal(state.phase==='queued',!!mode,detail)
    assert.deepEqual(state.marks,expected,detail)
    assert.deepEqual(state.checks,expected,detail)
    assert.deepEqual(state.hints.map(([name])=>name),expected,detail)
    if(mode)assert.ok(state.hints[0][1].includes(hints[mode]),detail)
    return state
  }
  const capture=async name=>{
    if(process.env.CAPTURE)await page.screenshot({path:'.work/reservation-'+(webgl?'3d-':'')+name+'-'+width+'.png'})
  }
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Hou Yi")')
    await press('.confirm button')
    await page.waitForFunction(()=>!!window.advance)
    assert.equal(await page.locator('canvas[data-layer="ground"]').count(),Number(webgl))
    await step(2)
    if(process.env.CAPTURE&&!webgl)await page.waitForFunction(()=>{
      advance(0)
      return drawn.has(game.player)&&drawn.has(foe)
    })
    await page.evaluate(()=>{prepare();game.lockHero(foe)})
    await tap('minion')
    assert.equal((await step(1,'minion')).queued,'minion')
    await capture('minion')
    await tap('tower')
    assert.equal((await step(1,'tower')).queued,'tower')
    await capture('tower')
    // A passive lock expiry must leave the structure tap intact.
    await page.evaluate(()=>{foe.revealed=0;foe.hiddenUntil=game.time+1})
    assert.equal((await step(1,'tower')).queued,'tower')
    assert.equal(await page.evaluate(()=>{game.settings.attackTiming=false;return game.input.lock}),null)
    assert.equal((await step(0)).queued,'tower')
    await page.evaluate(()=>{game.settings.attackTiming=true})
    await step(0,'tower')
    assert.equal((await step(2)).strike,'tower')
    // A superseding portrait tap arrives before sampling the Last Hit.
    await page.evaluate(()=>{foe.hiddenUntil=0;foe.revealed=500})
    await step(1)
    await page.evaluate(()=>{prepare(.14)})
    await tap('minion')
    await press('#portraits button:first-child')
    assert.equal((await step(1,'basic')).queued,'basic')
    await capture('basic')
    // Re-entering range after a cancellation cannot revive a tap.
    await page.evaluate(()=>{foe.x=68})
    assert.equal((await step(1)).queued,undefined)
    const caption=()=>page.evaluate(()=>document.querySelector('#status.pursuitEnded span')?.textContent)
    assert.equal(await caption(),'Out of range · Attack canceled')
    await capture('lost')
    await page.evaluate(()=>{foe.x=60})
    assert.equal((await step(4)).strike,undefined)
    await page.evaluate(()=>{prepare()})
    await tap('basic')
    await step(1,'basic')
    assert.equal(await caption(),undefined)
    // Both edges of a fresh press arrive before the next tick. The
    // enemy then disappears after the player's turn on that same tick.
    await page.evaluate(()=>{
      game.bot=u=>{
        if(u===foe){foe.revealed=0;foe.hiddenUntil=game.time+1}
      }
    })
    await tap('basic')
    assert.equal((await step(1)).queued,undefined)
    assert.equal(await caption(),'Target lost · Attack canceled')
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas','queued feedback, replacement, expiry and cancellation passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of [[1280,720],[740,320],[320,568]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
