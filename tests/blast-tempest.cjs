const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height,tag){
  const staff=tag==='staff'
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn').replace('const blastAim=!impact?', 'const blastAim=window.guide=!impact?')
      .replace('const bars=[],otherBars=[]','window.ringAt=blastPlan&&{point:screen(blastPlan.center),radius:s*1.4};$&')
    await route.fulfill({response,body})
  })
  await page.route('**/health.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('function clearBars(){',
      '$& window.barBoxes=targets;window.pickBar=pickBar')
    await route.fulfill({response,body})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      `[[pick.id,117,105,166,184],[${staff?167:193},112,${staff?193:167},142,109]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))`)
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
        window.foe=Object.assign(g.heroes[5],{x:52,y:50,ranks:[1,1,1],revealed:50,hp:5000,max:5000})
        if(${staff}){
          foe.empowered=g.time+4
          g.attack(foe,g.add(0,'minion',{x:52,y:55.5},5000,1,1))
          if(!foe.staffDash)throw Error('Staff did not start')
        }else if(!g.cast(foe,1,{x:0,y:1}))throw Error('Tempest did not start')
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("Hou Yi")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.waitForFunction(()=>{
    step()
    return drawn.has(game.player)&&drawn.has(foe)
  })
  const session=await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  const box=await page.locator('.spell.s1').boundingBox()
  const press={x:box.x+box.width/2,y:box.y+box.height/2,id:1}
  async function sample(tag,n=0){
    const result=await page.evaluate(n=>{
      step(n)
      const hit=guide.contacts.get(foe)
      return {hint:guide.hint,label:hit?.label,position:hit?.position,remaining:hit?.remaining,
        center:{x:guide.plan.center.x,y:guide.plan.center.y},queued:!!game.input.bufferedSkill,
        aria:document.querySelector('.spell.s1').getAttribute('aria-description')}
    },n)
    if(process.env.CAPTURE)await page.screenshot({path:'.work/blast-'+(staff?'staff':'tempest')+'-'+tag+'-'+width+'.png'})
    if(width===320&&tag!=='live'){
      const bars=await page.evaluate(()=>{
        const player=barBoxes.find(b=>b.u===game.player)
        const enemy=barBoxes.find(b=>b.u===foe)
        const hit=(x,b)=>pickBar(x,(b.top+b.bottom)/2,true)?.u===foe
        const bounds=b=>[b.left,b.top,b.right,b.bottom]
        return {player:bounds(player),enemy:bounds(enemy),beside:player.right<enemy.left,
          dial:hit(enemy.left+7,enemy),health:hit(enemy.right-6,enemy),wrong:hit(player.right-1,enemy)||hit(player.right-1,player)}
      })
      assert.ok(bars.beside&&bars.dial&&bars.health&&!bars.wrong,
        tag+' leaves the enemy level dial and HP tappable '+JSON.stringify(bars))
    }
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
  assert.match(miss.aria,staff?/Wukong dashes clear/:/Kaizer dashes clear/)
  await send('touchMove',press)
  await page.waitForSelector('#skillWheel.tapAim:visible')
  const hit=await sample('hit')
  assert.match(hit.aria,/Dash path/)
  assert.match(hit.label,/Center · −\d+ HP/)
  assert.deepEqual(hit.position,{x:52,y:54})
  assert.deepEqual(hit.center,hit.position)
  const circle=await page.locator('#cancelCast').boundingBox()
  await send('touchEnd')
  const queued=await sample('queued',3)
  assert.ok(queued.queued)
  assert.equal(queued.label,hit.label)
  assert.deepEqual(queued.center,hit.center)
  const cancel=page.locator('#cancelQueued')
  assert.deepEqual(await cancel.boundingBox(),circle)
  assert.ok(await page.evaluate(width=>{
    const button=document.querySelector('#cancelQueued')
    const b=button.getBoundingClientRect()
    const range=document.createRange()
    range.selectNodeContents(button)
    const text=range.getBoundingClientRect()
    const [x,y]=ringAt.point
    const clear=text.bottom<y-ringAt.radius||text.left>x+ringAt.radius
    return clear&&button.parentElement.classList.contains('upperCaption')===(width===320)&&
      b.width>=44&&b.height>=44&&document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)===button
  },width))
  await page.evaluate(()=>{step(3);step(5)})
  const live=await sample('live')
  assert.ok(!live.queued)
  assert.ok(await cancel.isHidden())
  assert.equal(live.label,hit.label)
  assert.deepEqual(live.center,hit.center)
  const landed=await page.evaluate(()=>{
    step(6);step(6);step(5)
    const before=foe.hp
    step(1)
    return {before,after:foe.hp}
  })
  assert.equal(landed.before,5000)
  assert.equal(landed.after,hit.remaining)
  assert.deepEqual(errors,[])
  console.log(width,height,miss.hint,hit.label,queued.label,live.label,landed)
  await page.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    const tags=['tempest','staff']
    for(const tag of process.argv[3]?[process.argv[3]]:tags){
      assert.ok(tags.includes(tag))
      await check(browser,320,568,tag)
      await check(browser,844,390,tag)
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
