const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height,mode){
  const thunder=mode==='thunder',hammer=mode==='hammer',jump=mode==='jump'
  const smash=mode==='smash'||thunder||hammer
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  const slow=jump&&process.env.SLOW_LEAP==='1'
  const resume={}
  if(slow)for(const clip of ['idle','spell3_1']){
    const gate=new Promise(done=>resume[clip]=done)
    await page.route('**/assets/123-'+clip+'.json',async route=>{
      await gate
      await route.continue()
    })
  }
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn;window.staged=arrivals.has(window.foe);window.ready=models.has(window.foe)').replace('placeUnitBars(otherBars,occupied,w,h)',
      '$&;window.plates=heroBars.slice();window.bars=sorted.map(b=>b.bounds)').replace('const soul=!impact&&player.hero.id===123?soulGuide(game,hidden):undefined',
      '$&;window.toHud=hudPoint;window.viewScale=s;window.viewAspect=aspect;window.guide='+(smash||jump?'mechAim':'soul'))
    await route.fulfill({response,body:body.replace('occupied.push(face)','$&;window.face={...face,px,py,r}')})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      `[[pick.id,${hammer?193:117},105,169,184],[${jump?123:thunder?537:hammer?117:193},166,167,142,109]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))`)
    await route.fulfill({response,body})
  })
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.step){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.step=(n=0)=>{nextHud=0;frame(last+n*1000/tickRate)}
        Object.assign(g.settings,{holdSkillInfo:false,leadAim:false,autoBuy:false,autoAttack:false,edgeCancel:false,skillIndicator:"precise"})
        g.time=20
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        Object.assign(p,{x:46,y:44,level:4,ranks:[1,1,1],silence:20.4})
        window.foe=Object.assign(g.heroes[5],{x:51,y:48,ranks:[1,1,1],revealed:50,hp:5000,max:5000})
        if(${jump}){
          Object.assign(foe,{x:49,y:44})
          p.silence=0
        }
        if(${smash}){
          Object.assign(g.settings,{leadAim:true,groupAim:false})
          Object.assign(foe,{x:${thunder||hammer?48.4:49},y:44})
          if(${hammer})Object.assign(foe,{earth:50,shield:120})
          p.silence=20.2
          if(!g.cast(foe,${thunder||hammer?0:1},{x:0,y:1}))throw Error('Dash did not start')
        }
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("'+(smash||jump?'Liu Shan':'Lu Bu')+'")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.evaluate(()=>step())
  if(jump||process.env.CAPTURE)await page.waitForFunction(slow=>{
    step()
    return drawn.has(game.player)&&(slow||drawn.has(foe))
  },slow)
  const session=await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  async function center(selector,id){
    const b=await page.locator(selector).boundingBox()
    return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  const press=await center('.spell.s1',2),aim={...press,x:press.x+32}
  const capture=tag=>process.env.CAPTURE&&page.screenshot({path:'.work/'+(slow?'slow-':'')+mode+'-steer-'+tag+'-'+width+'.png'})
  if(jump)await checkJump(page,send,press,aim,capture,slow&&resume)
  else if(smash)await checkSmash(page,send,press,aim,capture,hammer)
  else await checkSoul(page,send,press,aim,capture,await center('#stick',1))
  assert.deepEqual(errors,[])
  await page.close()
}

async function checkJump(page,send,press,aim,capture,resume){
  async function sample(tag,n){
    const result=await page.evaluate(n=>{
      step(n)
      const button=document.querySelector('.spell.s1')
      return {hint:guide.hint,label:guide.contacts.get(foe)?.label,
        queued:!!game.input.bufferedSkill,aria:button.getAttribute('aria-description')}
    },n)
    assert.ok(result.aria.includes(result.hint),JSON.stringify(result))
    if(result.label)assert.ok(result.aria.includes(result.label),JSON.stringify(result))
    await capture(tag)
    return result
  }
  assert.ok(await page.evaluate(()=>{
    const cast=game.cast(foe,2,{x:-1,y:0,distance:1})
    step(6)
    step(2)
    return cast
  }))
  await send('touchStart',press)
  await send('touchMove',aim)
  await page.waitForFunction(()=>!document.querySelector('#cancelCast').hidden)
  const early=await sample('windup',0)
  assert.match(early.label,/Unstoppable/)
  const dodge=await sample('dodge',1)
  assert.equal(dodge.label,undefined)
  assert.equal(dodge.hint,'Lu Bu dodges')
  await page.evaluate(()=>{for(let i=0;i<4;i++)step(6)})
  const landing=await sample('landing',3)
  assert.match(landing.label,/^Landing · /)
  await page.evaluate(()=>{game.player.silence=game.time+.3})
  const stop=await sample('interrupted',0)
  assert.equal(stop.label,undefined)
  assert.equal(stop.hint,'Lu Bu interrupts Smash')
  // The first frame of a queue prompt must already leave room for
  // the target's airborne badge. ResizeObserver runs after the draw.
  async function clear(settled){
    const overlap=await page.evaluate(settled=>{
      if(settled)step()
      const r=document.querySelector('#buffs [data-effect="castLock"]').getBoundingClientRect()
      const crosses=(b,r)=>b.left<r.right&&b.right>r.left&&b.top<r.bottom&&b.bottom>r.top
      if(bars.length!==2||crosses(...bars)||plates.some(b=>crosses(b,r)))return {bars,plates,chip:r.toJSON()}
    },settled)
    assert.equal(overlap,undefined)
  }
  await clear(false)
  await clear(true)
  if(resume){
    // Hold the simulation on the same leap frame through promotion.
    const mark=()=>page.evaluate(()=>({staged,ready,bottom:Math.min(...bars.map(b=>b.bottom))}))
    const portrait=await mark()
    const frame=await page.evaluate(()=>{
      const {left,right,top,bottom,width,px,py,r}=face
      const chip=document.querySelector('#buffs [data-effect="castLock"]').getBoundingClientRect()
      const blocked=[...plates,chip].some(b=>left<b.right&&right>b.left&&top<b.bottom&&bottom>b.top)
      return {blocked,width,dx:Math.abs(left+width/2-px),dy:Math.abs(top+width/2-py),r}
    })
    assert.ok(!frame.blocked&&frame.width>=20&&frame.dx<=1.5*frame.r+.01&&frame.dy<=frame.r+.01,JSON.stringify(frame))
    resume.idle()
    assert.ok(!portrait.staged&&!portrait.ready)
    await page.waitForFunction(()=>{step();return staged&&drawn.has(foe)})
    const before=await mark()
    assert.ok(before.staged&&!before.ready)
    assert.ok(Math.abs(before.bottom-portrait.bottom)<1)
    await clear(false)
    await capture('staged')
    resume.spell3_1()
    await page.waitForFunction(()=>{step();return ready})
    const after=await mark()
    assert.ok(!after.staged&&after.ready)
    assert.ok(Math.abs(after.bottom-before.bottom)<1)
    await clear(false)
    await capture('loaded')
  }
  await send('touchEnd')
  const queued=await sample('queued',3)
  assert.ok(queued.queued)
  assert.equal(queued.hint,stop.hint)
  assert.ok(await page.evaluate(()=>{
    step(6)
    return game.player.stun>game.time&&!game.player.cd[1]&&!game.input.bufferedSkill&&foe.hp===foe.max
  }))
  console.log(page.viewportSize(),early.label,dodge.hint,landing.label,queued.hint)
}

async function checkSmash(page,send,press,aim,capture,hammer){
  function sameHeading(a,b){
    // Storm and Stress slides along terrain in 30 Hz increments. A
    // partly completed step can differ by a few floating-point ulps.
    if(hammer)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-12)
    else assert.deepEqual(a,b)
  }
  async function sample(tag,n=0){
    const result=await page.evaluate(n=>{
      step(n)
      const hit=guide.contacts.get(foe)
      const button=document.querySelector('.spell.s1')
      return {hint:guide.hint,face:guide.plan.face,hp:hit?.remaining,label:hit?.label,
        queued:!!game.input.bufferedSkill,aria:button.getAttribute('aria-description')}
    },n)
    assert.ok(result.aria.includes(result.hint),JSON.stringify(result))
    if(result.label)assert.ok(result.aria.includes(result.label),JSON.stringify(result))
    if(hammer&&result.label)assert.ok(await page.evaluate(async()=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      const [x,y]=toHud(guide.contacts.get(foe).position),r=1.4*viewScale
      const line=document.querySelector('#status span').getBoundingClientRect()
      if(!line.width||line.left<0||line.right>innerWidth)return false
      if(line.left<x+r&&line.right>x-r&&line.top<y+r*viewAspect&&line.bottom>y-r*viewAspect)return false
      if(!game.input.bufferedSkill||innerWidth!==320)return true
      const cancel=document.querySelector('#cancelQueued'),box=cancel.getBoundingClientRect()
      return cancel.closest('.overEnemy.upperCaption')!==null&&box.width>=44&&
        document.elementFromPoint(box.left+box.width/2,box.top+box.height/2)===cancel
    }),'Keep the projected Smash ring clear of the countdown and queued Cancel')
    if(tag!=='queued')assert.ok(await page.evaluate(()=>{
      if(foe.hero.id!==117&&(foe.hero.id!==537||innerWidth!==320))return true
      const [other,self]=bars
      return other.left>=self.right
    }),'the enemy HP bar clears the silenced player while steering')
    await capture(tag)
    return result
  }
  await send('touchStart',press)
  await send('touchMove',aim)
  await page.waitForSelector('#skillWheel:not(.tapAim):visible')
  const miss=await sample('miss')
  assert.equal(miss.label,undefined)
  assert.match(miss.hint,/dashes clear/)
  await send('touchMove',press)
  await page.waitForSelector('#skillWheel.tapAim:visible')
  const hit=await sample('hit')
  assert.match(hit.aria,/Dash path/)
  assert.match(hit.label,/^Stun .* · −[0-9]+ HP$/)
  assert.ok(hit.face.y>.7)
  await send('touchEnd')
  const queued=await sample('queued',3)
  assert.ok(queued.queued)
  assert.equal(queued.label,hit.label)
  sameHeading(queued.face,hit.face)
  const landed=await page.evaluate(()=>{
    step(3)
    const {face}=game.player.claw
    step(6)
    step(3)
    return {face,hp:foe.hp,stunned:foe.stun>game.time}
  })
  sameHeading(landed.face,hit.face)
  assert.equal(landed.hp,hit.hp)
  assert.ok(landed.stunned)
  console.log(page.viewportSize(),hit.hint,queued.hint,queued.label,landed)
}

async function checkSoul(page,send,press,aim,capture,stick){
  const north={...stick,y:stick.y-34},south={...stick,y:stick.y+34}
  async function sample(tag,n=0){
    const result=await page.evaluate(n=>{
      step(n)
      const {label,queued,origin,shield}=guide
      const button=document.querySelector('.spell.s1')
      return {label,queued,y:origin.y,shield,aria:button.getAttribute('aria-description')}
    },n)
    assert.ok(result.aria.includes(result.label),JSON.stringify(result))
    await capture(tag)
    return result
  }
  await send('touchStart',stick)
  await send('touchMove',north)
  await send('touchStart',north,press)
  await send('touchMove',north,aim)
  await page.waitForFunction(()=>game.input.move.y<-.9&&!document.querySelector('#cancelCast').hidden)
  const miss=await sample('miss')
  assert.equal(miss.label,'No soul target')
  assert.ok(miss.y<43)
  await send('touchMove',south,aim)
  await page.waitForFunction(()=>game.input.move.y>.9)
  const hit=await sample('hit')
  assert.ok(hit.shield>=350)
  assert.equal(hit.label,'1 soul · '+Math.round(hit.shield)+' shield')
  assert.ok(hit.y>45)
  await send('touchEnd',aim)
  const queued=await sample('queued',6)
  assert.ok(queued.queued)
  assert.equal(queued.y,hit.y)
  assert.equal(queued.label,hit.label)
  const landed=await page.evaluate(()=>{
    step(6)
    const fx=game.fx.find(f=>f.halberd==='soul')
    return {y:fx.p.y,shield:game.player.shield,loss:Math.round(foe.max-foe.hp)}
  })
  await send('touchEnd')
  assert.equal(landed.y,hit.y)
  assert.equal(landed.shield,hit.shield)
  assert.ok(landed.loss>0)
  console.log(page.viewportSize(),miss.label,hit.label,queued.label,landed)
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    for(const mode of process.argv[3]?[process.argv[3]]:['soul','smash','jump','thunder','hammer']){
      assert.ok(mode==='soul'||mode==='smash'||mode==='jump'||mode==='thunder'||mode==='hammer')
      await check(browser,320,568,mode)
      await check(browser,844,390,mode)
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
