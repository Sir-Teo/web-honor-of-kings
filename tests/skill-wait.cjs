// Compare the live skill button with the combat clock through a disable,
// a missed target, a replacement and the handoff to an approach order.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const webgl=process.env.WEBGL==='1'

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  page.setDefaultTimeout(webgl?45000:20000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const tap=s=>touch?page.tap(s):page.click(s)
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
        g.time=60
        g.until=0
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        Object.assign(g.settings,{autoAttack:false,skillLabels:true,skillIndicator:'precise'})
        Object.assign(p,{x:50,y:50,ranks:[1,1,1],level:4})
        window.foe=Object.assign(g.heroes[5],{x:44,y:50,revealed:100})
        window.other=Object.assign(g.add(1,'minion',{x:55,y:46},4000,5,2),{skin:'warrior1'})
        window.advance=n=>frame(last+n*1000/tickRate)
        window.queue=(distance=6)=>{
          Object.assign(foe,{x:50-distance,hiddenUntil:0,revealed:100})
          Object.assign(p,{stun:g.time+.14,silence:g.time+.4})
          if(!g.lockTarget(other)||!requestSkill(g,1,{x:-1,y:0,distance}))throw Error('Missing skill reservation')
        }
      }`)
    await route.fulfill({response,body})
  })
  const capture=async name=>{
    if(process.env.CAPTURE)await page.screenshot({path:'.work/skill-wait-'+(webgl?'3d-':'')+name+'-'+width+'.png'})
  }
  const step=async(n,wait,reason)=>{
    const state=await page.evaluate(n=>{
      advance(n)
      const button=document.querySelector('.spell.s1'),label=button.firstChild
      const b=button.getBoundingClientRect(),r=label.getBoundingClientRect()
      return {wait:label.dataset.queueWait,visible:getComputedStyle(label,'::after').content,
        turn:button.style.getPropertyValue('--queue-turn'),text:label.textContent,
        hint:button.getAttribute('aria-description'),queued:button.hasAttribute('data-queued'),
        cancel:!document.getElementById('cancelQueued').hidden,lock:game.input.lock?.target===other,
        otherAlive:other.hp>0,hit:game.dajiShots[0]?.target===foe,
        cast:!!game.player.cd[1],name:foe.hero.name,lost:game.pursuitHint?.text,
        inside:r.left>=b.left&&r.right<=b.right&&r.top>=b.top&&r.bottom<=b.bottom,
        approaching:game.input.order?.target===foe}
    },n)
    const detail=JSON.stringify(state)
    assert.equal(state.lock,state.otherAlive,detail)
    assert.equal(state.wait,wait,detail)
    assert.equal(state.queued,!!wait||state.approaching,detail)
    assert.equal(state.cancel,touch&&state.queued,detail)
    if(!touch)assert.match(await page.locator('#keys').innerText(),state.queued?/Cancel cast/:/Move \/ attack/)
    if(state.queued){
      assert.ok(state.inside&&state.text==='Queued'&&!state.cast,detail)
      assert.ok(state.hint.startsWith('Queued · '+state.name),detail)
    }else assert.ok(!state.hint?.includes('Queued'),detail)
    if(wait){
      assert.ok(state.hint.includes(reason+' · '+wait),detail)
      assert.equal(state.visible,JSON.stringify(wait),detail)
    }else assert.equal(state.turn,'',detail)
    return state
  }
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await tap('#play')
    await tap('.roster button:has-text("Daji")')
    await tap('.confirm button')
    await page.waitForFunction(()=>!!window.advance)
    assert.equal(await page.locator('canvas[data-layer="ground"]').count(),Number(webgl))
    await page.evaluate(()=>advance(2))
    if(process.env.CAPTURE&&!webgl)await page.waitForFunction(()=>{
      advance(0)
      return drawn.has(game.player)&&drawn.has(foe)
    })
    // Hold across the exact half-second boundary, including a disable
    // that changes type before the queued skill can fire.
    const send=touch&&await sendTouch(page)
    const pressSkill=async()=>{
      if(!touch)return page.keyboard.down('q')
      const b=await page.locator('.spell.s0').boundingBox()
      await send('touchStart',{id:1,x:b.x+b.width/2,y:b.y+b.height/2})
    }
    const liftSkill=()=>touch?send('touchEnd'):page.keyboard.up('q')
    const prompt=async(n,caption=false)=>{
      await page.evaluate(n=>advance(n),n)
      if(touch&&!caption)return page.locator('#buffs [data-effect="castLock"].caption').textContent()
      return page.locator(caption?'#status span':'#castHint').textContent()
    }
    await page.evaluate(()=>{Object.assign(game.player,{stun:game.time+.3,silence:game.time+.7})})
    await pressSkill()
    assert.match(await prompt(0),/Stunned · Locked 0.7s/)
    await liftSkill()
    assert.match(await prompt(0,true),/Cast blocked · Stunned/)
    assert.ok(await page.evaluate(()=>!game.input.bufferedSkill&&!game.player.cd[0]))
    if(!touch){
      await page.evaluate(()=>{game.settings.clickCast=true})
      await page.keyboard.press('q')
      assert.match(await prompt(0),/Locked 0.7s/)
      await page.evaluate(()=>{game.player.silence=game.time+.5})
      assert.match(await prompt(0),/Left-click to queue · 0.5s/)
      await page.evaluate(()=>{game.player.silence=game.time+.7})
      await page.keyboard.press('Escape')
      await page.evaluate(()=>{game.settings.clickCast=false})
    }
    await pressSkill()
    assert.match(await prompt(5),/Stunned · Locked 0.6s/)
    assert.match(await prompt(1),/Release to queue · 0.5s/)
    assert.doesNotMatch(await page.locator('#status span').textContent(),/to queue|Cast blocked/)
    await capture('hold')
    await page.evaluate(()=>{game.player.mana=0})
    assert.match(await prompt(0),/Need 40 more MP/)
    await page.evaluate(()=>{game.player.mana=game.player.maxMana})
    assert.match(await prompt(0),/Release to queue · 0.5s/)
    if(touch){
      // Fill the strip with an additional active effect for one frame.
      await page.evaluate(()=>{game.player.azure=game.time+2})
      assert.match(await prompt(3,true),/Release to queue · 0.4s/)
      await page.evaluate(()=>{game.player.azure=0})
    }
    assert.match(await prompt(touch?3:6),/Release to queue · 0.3s/)
    await liftSkill()
    assert.doesNotMatch(await prompt(0,true),/to queue|Cast blocked/)
    assert.equal(await page.locator('.spell.s0 span').getAttribute('data-queue-wait'),'0.3s')
    await page.evaluate(()=>advance(8))
    assert.ok(await page.evaluate(()=>game.input.bufferedSkill?.i===0&&!game.player.cd[0]))
    await page.evaluate(()=>advance(1))
    assert.ok(await page.evaluate(()=>!game.input.bufferedSkill&&game.player.cd[0]>game.time))
    await page.evaluate(()=>queue())
    assert.equal((await step(0,'0.4s','Stunned')).turn,'0.0000turn')
    assert.equal((await step(6,'0.2s','Silenced')).turn,'0.5000turn')
    await capture('silence')
    // One hidden tick after the caster's turn cancels the pending spell.
    await page.evaluate(()=>{
      game.bot=u=>{if(u===foe){u.revealed=0;u.hiddenUntil=game.time+.02;game.bot=()=>{}}}
    })
    assert.equal((await step(1)).lost,'Target lost · Cast canceled')
    await capture('lost')
    assert.equal((await step(5)).cast,false)
    await page.evaluate(()=>queue(12))
    assert.equal((await step(0,'0.4s','Stunned')).lost,undefined)
    await step(6,'0.2s','Silenced')
    assert.ok((await step(6)).approaching)
    await capture('approach')
    if(touch)await tap('#cancelQueued')
    else await page.keyboard.press('Escape')
    assert.equal((await step(1)).cast,false)
    await page.evaluate(()=>queue())
    await step(6,'0.2s','Silenced')
    // A different unit owned the saved attack lock. Its death must not
    // take the queued cast, target ring or accessibility hint with it.
    await page.evaluate(()=>{other.hp=0})
    await step(5,'0.1s','Silenced')
    const released=await step(1)
    assert.ok(released.cast&&released.hit)
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas','queued wait, marked target, loss, approach, cancel and cast passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of [[320,568],[740,320],[1280,720]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
