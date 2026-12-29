const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height,tagPrefix){
  const gao=tagPrefix==='gao',moon=tagPrefix==='moon',staff=tagPrefix==='staff'
  const charge=tagPrefix==='charge',sling=tagPrefix==='sling',brand=tagPrefix==='brand'
  const skill=sling?'.spell.s1':gao?'.spell.s2':'.spell.s0'
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn').replace('const sweepAim=impact||split?', 'const sweepAim=window.guide=impact||split?')
      .replace('if(anchor!==target&&target.hero)pointToContact(hud,x,y,color,w,h,taken)',`
        if(anchor!==target&&target.hero){
          const pointer=pointToContact(hud,x,y,color,w,h,taken)
          if(target===window.foe)window.contactPointer={x,y,pointer}
        }`)
      .replace('const brand=brandAim(game,hidden)', 'const brand=window.brandRead=brandAim(game,hidden)')
      .replace('const sling=!split','const sling=window.slingRead=!split')
      .replace('placeUnitBars(otherBars,occupied,w,h)', '$&;window.staffBar=sorted.find(b=>b.u===window.foe)?.bounds')
      .replace('const bars=[],otherBars=[]',`
        if(sweepAim?.contacts.get(window.foe)?.position)
          window.ringAt={point:screen(sweepAim.contacts.get(window.foe).position),rx:1.4*s,ry:1.4*s*aspect}
        $&`)
    await route.fulfill({response,body})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      `[[pick.id,117,169,${charge?193:166},184],[${charge?166:staff||sling||brand?167:193},112,${brand?110:staff||sling?193:167},142,109]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))`)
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
        Object.assign(p,{x:46,y:50,level:4,ranks:[1,1,1],silence:${staff?0:moon?20.2:20.1}})
        window.foe=Object.assign(g.heroes[5],{x:${gao?52:51},y:50,ranks:[1,1,1],revealed:50,hp:5000,max:5000})
        if(${sling||brand}){
          foe.empowered=g.time+4
          g.attack(foe,g.add(0,'minion',{x:51,y:55.5},5000,1,1))
          if(!foe.staffDash)throw Error('Staff did not start')
        }else if(${charge}){
          foe.charge=g.time+4
          g.attack(foe,g.add(0,'minion',{x:51,y:55.5},5000,1,1))
          if(!foe.chargeDash)throw Error('Charge did not start')
        }else if(${!staff}&&!g.cast(foe,1,{x:0,y:1}))throw Error('Tempest did not start')
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap(`.roster button:has-text("${brand?'Kaizer':gao||sling?'Gao':moon||staff?'Ying':'Lian Po'}")`)
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.waitForFunction(()=>{
    step()
    return drawn.has(game.player)&&drawn.has(foe)
  })
  const session=await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  if(staff){
    await sweep(page,send,width,true)
    assert.deepEqual(errors,[])
    await page.close()
    return
  }
  const box=await page.locator(skill).boundingBox()
  const press={x:box.x+box.width/2,y:box.y+box.height/2,id:1}
  if(sling||brand){
    await throwCrossing(page,send,width,press,brand)
    assert.deepEqual(errors,[])
    await page.close()
    return
  }
  async function sample(tag,n=0){
    const result=await page.evaluate(([skill,n])=>{
      step(n)
      const hit=guide.contacts.get(foe)
      return {hint:guide.hint,label:hit?.label,position:hit?.position,remaining:hit?.remaining,
        first:hit?.events?.[0].hp,next:hit?.events?.[1]?.hit.at,at:hit?.at,time:game.time,queued:!!game.input.bufferedSkill,
        aria:document.querySelector(skill).getAttribute('aria-description')}
    },[skill,n])
    if(process.env.CAPTURE)await page.screenshot({path:'.work/'+(charge?'ram-charge':tagPrefix+'-tempest')+'-'+tag+'-'+width+'.png'})
    for(const part of result.hint.split(' · '))assert.ok(result.aria.includes(part),JSON.stringify(result))
    if(result.label)assert.ok(result.aria.includes(moon?result.label.split(' · ').at(-1):result.label))
    return result
  }
  await send('touchStart',press)
  await send('touchMove',{...press,x:press.x+32})
  // Chrome can coalesce pointer moves until the next display frame.
  // Wait for each thumb state before advancing the controlled clock.
  await page.waitForSelector('#skillWheel:not(.tapAim):visible')
  const miss=await sample('miss')
  assert.equal(miss.label,undefined,JSON.stringify(miss))
  assert.match(miss.aria,charge?/Arthur dashes clear/:/Kaizer dashes clear/)
  await send('touchMove',press)
  await page.waitForSelector('#skillWheel.tapAim:visible')
  const hit=await sample('hit')
  assert.match(hit.aria,/Dash path/)
  assert.match(hit.label,gao?/^−\d+ HP$/:/Launch · −\d+ HP/)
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
  const live=await sample('live',charge?3:5)
  assert.ok(await cancel.isHidden())
  assert.ok(!live.queued)
  assert.ok(await page.locator('#openingWalk').isHidden(),'no jungle prompt during a visible duel')
  assert.equal(live.label,hit.label)
  assert.deepEqual(live.position,hit.position)
  const landed=await page.evaluate(n=>{
    while(n>5){step(5);n-=5}
    step(n-1)
    const before=foe.hp
    step(1)
    return {before,after:foe.hp,y:foe.y,launch:foe.launchedUntil>game.time}
  },Math.round((hit.at-live.time)*30))
  assert.equal(landed.before,5000)
  assert.equal(landed.after,moon?hit.first:hit.remaining)
  if(moon){
    assert.match(hit.hint,/2 hits/)
    const second=await page.evaluate(n=>{
      while(n>5){step(5);n-=5}
      step(n-1)
      const before=foe.hp
      step(1)
      return {before,hp:foe.hp,y:foe.y}
    },Math.round((hit.next-hit.at)*30))
    assert.equal(second.before,hit.first)
    assert.equal(second.hp,hit.remaining)
    assert.equal(second.y,hit.position.y)
  }
  assert.equal(landed.y,hit.position.y)
  assert.equal(landed.launch,!gao)
  if(moon)await sweep(page,send,width)
  assert.deepEqual(errors,[])
  console.log(width,height,miss.hint,hit.label,queued.label,live.label,landed)
  await page.close()
}

// Start the replacement skill on the same Ying page. A Sweep on
// return is free and must keep its original landing through release.
async function throwCrossing(page,send,width,press,brand){
  async function sample(tag,n=0){
    const frame=await page.evaluate(([n,brand])=>{
      step(n)
      const hit=(brand?brandRead?.path:slingRead?.contacts)?.find(h=>h.target===foe)
      const button=document.querySelector(brand?'.spell.s0':'.spell.s1')
      return {at:hit?.at,y:hit?.p.y,caught:brandRead?.caught,aria:button.getAttribute('aria-description')}
    },[n,brand])
    if(process.env.CAPTURE)await page.screenshot({path:'.work/'+(brand?'brand':'sling')+'-staff-'+tag+'-'+width+'.png'})
    return frame
  }
  await send('touchStart',press)
  await send('touchMove',{...press,x:press.x+32})
  await page.waitForSelector('#skillWheel:not(.tapAim):visible')
  const miss=await sample('miss')
  assert.equal(miss.at,undefined)
  assert.match(miss.aria,/Wukong dashes clear/)
  await send('touchMove',press)
  await page.waitForSelector('#skillWheel.tapAim:visible')
  const held=await sample('held')
  assert.match(held.aria,brand?/Wukong · Dash path · −[0-9]+ HP/:/Wukong · Dash path · Sling · [0-9.]+s · −[0-9]+ HP/)
  assert.ok(held.y>52)
  await send('touchEnd')
  const queued=await sample('queued',1)
  assert.equal(await page.evaluate(()=>game.input.bufferedSkill?.i),brand?0:1)
  const cancel=page.getByRole('button',{name:/^Cancel queued /})
  assert.equal(await cancel.evaluate(el=>{
    const r=el.getBoundingClientRect()
    if(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==el)return 'blocked'
    return el.parentElement.classList.contains('rimIcon')
  }),width===320,'Keep Cancel clickable without hiding the hero or throw ring')
  if(brand){
    assert.equal(queued.at,held.at)
    assert.equal(queued.y,held.y)
    assert.equal(queued.caught,held.caught)
    const result=await page.evaluate(()=>{
      for(let i=0;i<24&&!foe.brandSlow;i++)step(1)
      const at=game.time,loss=Math.round(5000-foe.hp),y=foe.y
      for(let i=0;i<24&&game.player.blade;i++)step(1)
      return {at,loss,y,caught:game.player.brand>game.time?game.time:null}
    })
    assert.equal(result.at,held.at)
    assert.equal(result.y,held.y)
    assert.equal(result.caught,held.caught)
    assert.ok(held.aria.includes('−'+result.loss+' HP'))
    console.log(width,'Brand staff held, queued, hit and catch',result)
    return
  }
  const flying=await sample('flight',6)
  for(const frame of [queued,flying]){
    assert.equal(frame.at,held.at)
    assert.equal(frame.y,held.y)
  }
  const result=await page.evaluate(()=>{
    for(let i=0;i<24&&!foe.dagger;i++)step(1)
    return {at:game.time,hit:!!foe.dagger,y:foe.y,loss:Math.round(5000-foe.hp)}
  })
  assert.ok(result.hit)
  assert.equal(result.at,held.at)
  assert.equal(result.y,held.y)
  assert.ok(held.aria.includes('−'+result.loss+' HP'))
  console.log(width,'Sling staff held, queued, flying and live',result)
}

async function sweep(page,send,width,staff=false){
  await page.evaluate(staff=>{
    const p=game.player
    Object.assign(foe,{x:60,y:50,hp:5000,stun:0,launchedUntil:0})
    if(!game.cast(p,2,{x:-1,y:0}))throw Error('Starburn did not start')
    for(let j=0;j<33;j++)game.tick(1/30)
    // Aim both landings through the portrait on narrow screens.
    // The staff stops 1.5 units short of its marked soldier.
    Object.assign(foe,{x:staff?49:50,y:staff?44:45,revealed:game.time+10})
    if(staff){
      const minion=game.add(0,'minion',{x:49,y:49.5},5000,1,1)
      foe.empowered=game.time+4
      game.attack(foe,minion)
      if(!foe.staffDash)throw Error('Staff did not start')
    }else{
      foe.cd[1]=0
      if(!game.cast(foe,1,{x:0,y:1}))throw Error('Tempest did not start')
    }
    step()
  },staff)
  const button=page.locator('.spell.s2'),box=await button.boundingBox()
  const press={x:box.x+box.width/2,y:box.y+box.height/2,id:1}
  await send('touchStart',press)
  await page.waitForFunction(()=>game.input.previewAt===game.time&&game.player.star?.returning)
  const read=async(tag,n=0)=>{
    const result=await page.evaluate(n=>{
      window.contactPointer=null
      step(n)
      const box=selector=>{
        const element=document.querySelector(selector)
        if(!element||element.hidden)return
        const {left,right,top,bottom}=element.getBoundingClientRect()
        const center=document.elementFromPoint((left+right)/2,(top+bottom)/2)
        return {left,right,top,bottom,clickable:element.contains(center)}
      }
      const face=box('#portraits button:not([hidden])'),cancel=box('#cancelQueued')
      const hit=guide.contacts.get(foe)
      return {face,cancel,marker:window.contactPointer,hint:guide.hint,queued:!!guide.plan.queued,x:guide.plan.origin.x,
        label:hit.label,remaining:hit.remaining,hp:foe.hp,position:hit.position}
    },n)
    if(process.env.CAPTURE)await page.screenshot({path:'.work/sweep-'+(staff?'staff':'tempest')+'-'+tag+'-'+width+'.png'})
    const text=await button.getAttribute('aria-description')
    assert.ok(text.includes(result.hint)&&text.includes(result.label),text)
    const {face,cancel,marker}=result
    assert.ok(face.clickable)
    if(result.queued)assert.ok(cancel.clickable)
    if(width===320&&tag!=='live'){
      if(staff)assert.ok(await page.evaluate(()=>{
        const signals=document.querySelector('#directSignals').getBoundingClientRect()
        return staffBar.right<=signals.left
      }),'the staff user’s level and HP leave the team signals clear')
      const {x,y,pointer}=marker
      assert.ok(Math.hypot(x-(face.left+face.right)/2,y-(face.top+face.bottom)/2)<(face.right-face.left)/2+5,JSON.stringify({marker,face}))
      assert.ok(pointer,JSON.stringify(marker))
      for(const b of [face,cancel].filter(Boolean))
        assert.ok(pointer.right<=b.left||pointer.left>=b.right||pointer.bottom<=b.top||pointer.top>=b.bottom)
    }else assert.equal(marker?.pointer,undefined)
    return result
  }
  const held=await read('held')
  assert.match(held.hint,/Sweep in .*2 burns/)
  assert.equal(held.x,46)
  await send('touchEnd')
  const queued=await read('queued',1)
  assert.ok(queued.queued)
  assert.equal(queued.label,held.label)
  const live=await read('live',5)
  assert.ok(!live.queued)
  assert.equal(live.remaining,held.remaining)
  assert.deepEqual(live.position,held.position)
  const result=await page.evaluate(()=>{
    step(5)
    const before=foe.hp
    step(1)
    const y=foe.y,after=foe.hp,hint=guide.hint
    step(3);step(3)
    return {before,after,hint,y,hp:foe.hp}
  })
  assert.equal(result.before,held.hp)
  assert.equal(result.y,held.position.y)
  assert.ok(result.after<result.before&&result.after>held.remaining)
  assert.match(result.hint,/Burn in/)
  assert.equal(result.hp,held.remaining)
  console.log(width,held.hint,held.label,result)
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    const tags=['gao','ram','moon','staff','charge','sling','brand']
    for(const tag of process.argv[3]?[process.argv[3]]:tags){
      assert.ok(tags.includes(tag))
      await check(browser,320,568,tag)
      await check(browser,844,390,tag)
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
