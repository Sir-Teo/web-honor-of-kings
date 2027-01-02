const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height,mode){
  const staff=mode==='staff',charge=mode==='charge',tempest=mode==='tempest'||staff
  const hero=tempest?'Kaizer':'Wukong'
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn').replace('advance=advanceAim(game,hidden)',
      '$&;window.toHud=hudPoint;window.guide='+(tempest?'tempest':'advance'))
    await route.fulfill({response,body})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      `[[pick.id,117,105,169,184],[pick.id===193?167:${charge?166:193},${charge?193:166},123,142,109]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))`)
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
        window.foe=Object.assign(g.heroes[5],{x:51,y:45.8,ranks:[1,1,1],revealed:50,hp:5000,max:5000})
        if(${staff||charge}){
          g.settings.leadAim=true
          p.silence=g.time+.1
          g.settings.dashAim='target'
          Object.assign(foe,{x:49,y:44})
          foe[${charge}?'charge':'empowered']=g.time+4
          g.attack(foe,g.add(0,'minion',{x:49,y:49.5},5000,1,1))
          if(!foe.staffDash&&!foe.chargeDash)throw Error('Lunge did not start')
        }
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("'+hero+'")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.evaluate(()=>step())
  if(staff||charge||process.env.CAPTURE)await page.waitForFunction(()=>{
    step()
    return drawn.has(game.player)&&drawn.has(foe)
  })
  const session=await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  async function center(selector,id){
    const b=await page.locator(selector).boundingBox()
    return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  const stick=await center('#stick',1)
  const north={...stick,y:stick.y-34},south={...stick,y:stick.y+34}
  const press=await center('.spell.s1',2),aim={...press,x:press.x+32}
  if(staff||charge){
    const read=async(tag,n=0)=>{
      const frame=await page.evaluate(n=>{
        step(n)
        const aria=document.querySelector('.spell.s1').getAttribute('aria-description')
        if(guide.path)return {at:guide.at,loss:Math.round(foe.hp-(guide.remaining??foe.hp)),
          point:guide.position,to:guide.path.end,aria}
        const hit=guide.contacts.get(foe)
        return {at:hit?.launch,loss:Math.round(hit?.hpLoss||0),point:hit?.position,to:guide.dash.to,
          aria}
      },n)
      if(width===844&&frame.point)assert.ok(await page.evaluate(async point=>{
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        const [x,y]=toHud(point)
        const line=document.querySelector('#status span').getBoundingClientRect()
        return line.width>0&&line.left>=0&&line.right<=innerWidth&&
          (line.left>x+24||line.right<x-24||line.bottom<y-16||line.top>y+16)
      },frame.point),'Keep the launch countdown clear of the projected contact')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/'+(charge?'advance-charge':'tempest-staff')+'-'+tag+'-'+width+'.png'})
      return frame
    }
    await send('touchStart',press)
    await send('touchMove',aim)
    await page.waitForSelector('#skillWheel:not(.tapAim):visible')
    const miss=await read('miss')
    assert.equal(miss.loss,0)
    assert.match(miss.aria,charge?/Arthur dashes clear/:/Wukong dashes clear/)
    await send('touchMove',press)
    await page.waitForSelector('#skillWheel.tapAim:visible')
    const held=await read('held')
    assert.ok(held.point.y>46&&held.to.y>45)
    assert.match(held.aria,charge?/Arthur · Dash path · −[0-9]+ HP/:/Wukong · Dash path · Launch · −[0-9]+ HP/)
    await send('touchEnd')
    const queued=await read('queued',1)
    assert.deepEqual(queued.to,held.to)
    assert.equal(queued.at,held.at)
    assert.equal(queued.loss,held.loss)
    if(width===320)assert.ok(await page.evaluate(()=>{
      const button=document.querySelector('#cancelQueued'),r=button.getBoundingClientRect()
      return button.parentElement.classList.contains('rimIcon')&&r.width>=44&&r.height>=44&&
        button.getAttribute('aria-label').startsWith('Cancel queued ')&&
        document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===button
    }),'Leave the Staff approach and the predicted slash visible through Cancel')
    const result=await page.evaluate(charge=>{
      for(let i=0;i<24&&!(charge?game.player.double:foe.launchedUntil);i++)step(1)
      const at=game.time,loss=Math.round(5000-foe.hp)
      for(let i=0;i<(charge?3:1);i++)step(6)
      return {at,loss,to:{x:game.player.x,y:game.player.y}}
    },charge)
    assert.deepEqual(result,{at:held.at,loss:held.loss,to:held.to})
    assert.deepEqual(errors,[])
    console.log(width,charge?'Advance through Charge':'Tempest through Staff','held, queued and landed',result)
    await page.close()
    return
  }
  const sample=async(name,n=0)=>{
    const result=await page.evaluate(n=>{
      step(n)
      const {hint}=guide
      const path=guide.path??{origin:guide.dash.from,end:guide.dash.to}
      const label=guide.label??guide.contacts?.get(foe)?.label
      const queued=!!game.input.bufferedSkill
      const status=document.querySelector('#status span')
      const b=status?.getBoundingClientRect()
      return {hint,label,queued,origin:path.origin.y,end:path.end,status:status?.textContent,
        fit:b&&b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight&&b.height>0}
    },n)
    if(!result.queued){
      assert.ok(result.fit)
      assert.equal(result.status,result.hint)
      assert.ok((await page.locator('.spell.s1').getAttribute('aria-description')).includes(result.hint))
    }
    if(process.env.CAPTURE)await page.screenshot({path:'.work/'+mode+'-steer-'+name+'-'+width+'.png'})
    return result
  }
  await send('touchStart',stick)
  await send('touchMove',north)
  await send('touchStart',north,press)
  await send('touchMove',north,aim)
  await page.waitForFunction(()=>game.input.move.y<-.9&&!document.querySelector('#cancelCast').hidden)
  const miss=await sample('miss')
  assert.equal(miss.hint,tempest?'No slash target':'Dash only')
  assert.ok(miss.origin<43)
  await send('touchMove',south,aim)
  await page.waitForFunction(()=>game.input.move.y>.9)
  const hit=await sample('hit')
  assert.match(hit.hint,tempest?/^2 hits · Launch in /:/^Vault in /)
  assert.ok(hit.origin>45)
  if(tempest)assert.ok(hit.end.y>miss.end.y+2)
  else assert.ok(hit.end.x>miss.end.x+3)
  await send('touchEnd',aim)
  const queued=await sample('queued',6)
  assert.ok(queued.queued)
  // In portrait the target stands inside Cancel. Its label must leave
  // the middle open while the entire circle still accepts a tap.
  if(width===320)assert.ok(await page.evaluate(()=>{
    const button=document.querySelector('#cancelQueued')
    const r=button.getBoundingClientRect()
    const range=document.createRange()
    range.selectNodeContents(button)
    const label=range.getBoundingClientRect()
    return button.parentElement.classList.contains('overEnemy')&&r.width>=44&&r.height>=44&&
      label.top>r.y+.6*r.height&&label.bottom<=r.bottom&&
      document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===button
  }))
  assert.deepEqual(queued.end,hit.end)
  assert.equal(queued.label,hit.label)
  await page.evaluate(()=>step(6))
  await send('touchEnd')
  const landed=await page.evaluate(()=>{
    for(let i=0;i<6;i++)step(6)
    return {x:game.player.x,y:game.player.y,loss:Math.round(foe.max-foe.hp)}
  })
  assert.ok(Math.hypot(landed.x-hit.end.x,landed.y-hit.end.y)<1e-6,JSON.stringify({landed,hit}))
  assert.equal(hit.label,(tempest?'2 hits · ':'')+'−'+landed.loss+' HP')
  assert.deepEqual(errors,[])
  console.log(width,height,miss.hint,hit.hint,queued.hint,hit.label,landed.x,landed.y)
  await page.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    for(const mode of process.argv[3]?[process.argv[3]]:['advance','tempest','staff','charge']){
      assert.ok(['advance','tempest','staff','charge'].includes(mode))
      await check(browser,320,568,mode)
      await check(browser,844,390,mode)
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
