const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn').replace('const sweepAim=impact||split?', 'const sweepAim=window.guide=impact||split?')
      .replace('const bars=[],otherBars=[]',`
        if(sweepAim?.contacts.get(window.foe)?.position)
          window.ringAt={point:screen(sweepAim.contacts.get(window.foe).position),rx:1.4*s,ry:1.4*s*aspect}
        $&`)
    await route.fulfill({response,body})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      '[[pick.id,117,169,166,184],[193,112,167,142,109]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
    await route.fulfill({response,body})
  })
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.step){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.step=(n=0)=>{nextHud=0;frame(last+n*1000/tickRate)}
        Object.assign(g.settings,{holdSkillInfo:false,leadAim:true,groupAim:false,autoBuy:false,autoAttack:false,edgeCancel:false,skillIndicator:"precise"})
        g.time=20
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        Object.assign(p,{x:46,y:50,level:4,ranks:[1,1,1],silence:20.1})
        window.foe=Object.assign(g.heroes[5],{x:51,y:50,ranks:[1,1,1],revealed:50,hp:5000,max:5000})
        if(!g.cast(foe,1,{x:0,y:1}))throw Error('Tempest did not start')
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("Lian Po")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.waitForFunction(()=>{
    step()
    return drawn.has(game.player)&&drawn.has(foe)
  })
  const session=await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  const box=await page.locator('.spell.s0').boundingBox()
  const press={x:box.x+box.width/2,y:box.y+box.height/2,id:1}
  async function sample(tag,n=0){
    const result=await page.evaluate(n=>{
      step(n)
      const hit=guide.contacts.get(foe)
      return {hint:guide.hint,label:hit?.label,position:hit?.position,remaining:hit?.remaining,
        at:hit?.at,time:game.time,queued:!!game.input.bufferedSkill,
        aria:document.querySelector('.spell.s0').getAttribute('aria-description')}
    },n)
    if(process.env.CAPTURE)await page.screenshot({path:'.work/ram-tempest-'+tag+'-'+width+'.png'})
    for(const part of result.hint.split(' · '))assert.ok(result.aria.includes(part),JSON.stringify(result))
    if(result.label)assert.ok(result.aria.includes(result.label))
    return result
  }
  await send('touchStart',press)
  await send('touchMove',{...press,x:press.x+32})
  // Chrome can coalesce pointer moves until the next display frame.
  // Wait for each thumb state before advancing the controlled clock.
  await page.waitForSelector('#skillWheel:not(.tapAim):visible')
  const miss=await sample('miss')
  assert.equal(miss.label,undefined,JSON.stringify(miss))
  assert.match(miss.aria,/Kaizer dashes clear/)
  await send('touchMove',press)
  await page.waitForSelector('#skillWheel.tapAim:visible')
  const hit=await sample('hit')
  assert.match(hit.aria,/Dash path/)
  assert.match(hit.label,/Launch · −\d+ HP/)
  assert.ok(hit.position.y>52)
  const circle=await page.locator('#cancelCast').boundingBox()
  await send('touchEnd')
  const queued=await sample('queued',1)
  assert.ok(queued.queued)
  assert.equal(queued.label,hit.label)
  assert.deepEqual(queued.position,hit.position)
  const cancel=page.locator('#cancelQueued')
  assert.deepEqual(await cancel.boundingBox(),circle)
  const placement=await page.evaluate(()=>{
    const button=document.querySelector('#cancelQueued')
    const b=button.getBoundingClientRect()
    const range=document.createRange()
    range.selectNodeContents(button)
    const text=range.getBoundingClientRect()
    const {point:[x,y],rx,ry}=ringAt
    return {top:button.parentElement.classList.contains('upperCaption'),
      clickable:document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)===button,
      clearance:Math.max(y-ry-text.bottom,text.left-x-rx)}
  })
  assert.ok(placement.clickable&&placement.clearance>0,JSON.stringify(placement))
  assert.equal(placement.top,width===320)
  const live=await sample('live',5)
  assert.ok(await cancel.isHidden())
  assert.ok(!live.queued)
  assert.equal(live.label,hit.label)
  assert.deepEqual(live.position,hit.position)
  const landed=await page.evaluate(n=>{
    step(n-1)
    const before=foe.hp
    step(1)
    return {before,after:foe.hp,y:foe.y,launch:foe.launchedUntil>game.time}
  },Math.round((hit.at-live.time)*30))
  assert.equal(landed.before,5000)
  assert.equal(landed.after,hit.remaining)
  assert.equal(landed.y,hit.position.y)
  assert.ok(landed.launch)
  assert.deepEqual(errors,[])
  console.log(width,height,miss.hint,hit.label,queued.label,live.label,landed)
  await page.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    await check(browser,320,568)
    await check(browser,844,390)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
