const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height,slot){
  const note=slot===1,pick=note?'Cai Yan':'Sun Bin',tag=['bomb','note','lapse'][slot]
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn').replace(note?'const notes=notePreview(':'const clock=timeGuide(',
      note?'const notes=window.guide=notePreview(':'const clock=window.guide=timeGuide(')
    await route.fulfill({response,body})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      '[[pick.id,117,105,166,169],[167,112,193,142,109]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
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
        Object.assign(p,{x:46,y:50,level:4,ranks:[1,1,1],silence:20.2})
        window.foe=Object.assign(g.heroes[5],{x:52,y:50,empowered:24,revealed:50,hp:5000,max:5000})
        g.attack(foe,g.add(0,'minion',{x:52,y:55.5},5000,1,1))
        if(!foe.staffDash)throw Error('Staff did not start')
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("'+pick+'")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.waitForFunction(()=>{
    step()
    return drawn.has(game.player)&&drawn.has(foe)
  })
  const session=await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  const box=await page.locator('.spell.s'+slot).boundingBox()
  const press={x:box.x+box.width/2,y:box.y+box.height/2,id:1}
  async function sample(state,n=0){
    const result=await page.evaluate(({slot,n})=>{
      step(n)
      const hit=(guide?.path??guide?.victims)?.find(h=>h.target===foe)
      return {hint:guide?.description,queued:!!game.input.bufferedSkill,
        position:hit&&{x:hit.p.x,y:hit.p.y},loss:hit?.hpLoss??hit?.hit?.loss,
        tick:hit&&Math.ceil(((guide.at??game.time+hit.at)-20)*30-1e-8),
        aria:document.querySelector('.spell.s'+slot).getAttribute('aria-description')}
    },{slot,n})
    if(process.env.CAPTURE)await page.screenshot({path:'.work/support-'+tag+'-'+state+'-'+width+'.png'})
    assert.ok(result.hint&&result.aria.includes(result.hint),JSON.stringify(result))
    return result
  }
  await send('touchStart',press)
  await send('touchMove',{...press,x:press.x+32})
  await page.waitForSelector('#skillWheel:not(.tapAim):visible')
  const miss=await sample('miss')
  assert.match(miss.aria,/Wukong dashes clear/)
  assert.equal(miss.position,undefined)
  await send('touchMove',press)
  await page.waitForSelector('#skillWheel.tapAim:visible')
  const hit=await sample('hit')
  assert.match(hit.aria,/Dash path/)
  assert.ok(hit.loss>0&&hit.aria.includes('−'+Math.round(hit.loss)+' HP'))
  assert.deepEqual(hit.position,{x:52,y:54})
  await send('touchEnd')
  const queued=await sample('queued',3)
  assert.ok(queued.queued)
  const live=await sample('live',4)
  assert.ok(!live.queued)
  for(const plan of [queued,live]){
    assert.equal(plan.loss,hit.loss)
    assert.equal(plan.tick,hit.tick)
    assert.deepEqual(plan.position,hit.position)
  }
  const landed=await page.evaluate(({slot,tick})=>{
    function advance(n){
      while(n>0){const chunk=Math.min(5,n);step(chunk);n-=chunk}
    }
    advance(tick-8)
    const before=foe.hp
    step(1)
    const contact=foe.hp
    if(slot===0)advance(90)
    return {before,contact,after:foe.hp}
  },{slot,tick:hit.tick})
  assert.equal(landed.before,5000)
  assert.ok(landed.contact<5000)
  assert.ok(Math.abs(landed.after-(5000-hit.loss))<1e-6,JSON.stringify(landed))
  assert.deepEqual(errors,[])
  console.log(width,height,tag,miss.hint,hit.hint,hit.tick,landed)
  await page.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    for(const slot of process.argv[3]?[Number(process.argv[3])]:[1,0,2]){
      assert.ok([0,1,2].includes(slot))
      await check(browser,320,568,slot)
      await check(browser,844,390,slot)
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
