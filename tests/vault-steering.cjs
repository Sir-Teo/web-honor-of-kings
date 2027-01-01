// The two thumbs can reverse the predicted outcome without changing
// the skill's bearing or waiting for another simulation tick.
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height,staff=false){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  if(staff)await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      '[[pick.id,117,105,169,184],[167,166,123,193,142]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
    await route.fulfill({response,body})
  })
  await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn').replace(/const crosshair=!impact&&precisionPose.*$/m,
      '$&;window.centers=[ringOrigin,crosshair?.origin,areas?.find(a=>a.name==="sector90")?.point]')
      .replace('function drawVault(){','$&;window.vaultPoint=vaultAnchor')
      .replace('const landingPlan=landingGuide(game,flashPoint,tower,pit)','$&;window.landing=landingPlan')
    await route.fulfill({response,body})
  })
  if(width===320)await page.route('**/health.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('function clearBars(){',
      '$& window.barBoxes=targets;window.pickBar=pickBar;window.labelBox=null')
      .replace('ctx.fillText(label,center,-14,w-12)',`
        if(u===window.foe){
          const {a,d,e,f}=ctx.getTransform()
          window.labelBox={left:e/a+center-w/2,right:e/a+center+w/2,top:f/d-26,bottom:f/d-10}
        }
        $&`)
    await route.fulfill({response,body})
  })
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.step){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.step=(n=0)=>{nextHud=0;frame(last+n*1000/tickRate)}
        Object.assign(g.settings,{holdSkillInfo:false,leadAim:false,autoBuy:false,autoAttack:false,edgeCancel:false})
        g.time=20
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        Object.assign(p,{x:46,y:44,level:4,ranks:[1,1,1],silence:20.3})
        p.bonus.speed=200
        window.foe=Object.assign(g.heroes[5],{x:53.2,y:44,revealed:50,hp:5000,max:5000})
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("Consort Yu")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.evaluate(()=>step())
  if(staff)await page.evaluate(()=>{
    const g=game
    g.player.silence=g.time+.1
    Object.assign(foe,{x:51.5,y:44,empowered:g.time+4})
    const d=5.5*Math.SQRT1_2
    g.attack(foe,g.add(0,'minion',{x:foe.x+d,y:foe.y+d},5000,1,1))
    if(!foe.staffDash||!g.lockHero(foe))throw Error('Missing marked staff lunge')
  })
  if(staff||process.env.CAPTURE)await page.waitForFunction(()=>{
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
  const skill=page.locator('.spell.s2'),press=await center('.spell.s2',2),aim={...press,x:press.x+32}
  if(staff){
    async function read(stage){
      const point=await page.evaluate(()=>{
        window.vaultPoint=null
        step()
        return vaultPoint?.x>foe.x+1&&{x:vaultPoint.x,y:vaultPoint.y}
      })
      assert.equal(await page.evaluate(()=>window.landing?.labels[0]),'Enters tower range')
      assert.ok(point,stage+' uses the staff landing')
      const text=await page.locator('#status span').first().textContent()
      assert.match(text,/6 bolts · [0-9]+ HP/)
      assert.ok((await skill.getAttribute('aria-description')).includes(text))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/vault-staff-'+stage+'-'+width+'.png'})
      return {point,text}
    }
    await send('touchStart',press)
    const held=await read('held')
    await send('touchEnd')
    assert.deepEqual(await read('queued'),held)
    assert.equal(await page.evaluate(()=>game.input.bufferedSkill?.i),2)
    if(width===320)assert.ok(await page.evaluate(()=>{
      const style=document.querySelector('#cancelCast').classList
      return style.contains('overEnemy')&&style.contains('leftMark')&&!style.contains('upperCaption')
    }),'Keep the upper rim clear of Wukong while his landing clears the caption')
    await page.tap('#cancelQueued')
    assert.ok(await page.evaluate(()=>{
      step()
      return !game.input.bufferedSkill&&!window.landing
    }),'Cancel clears the tower guide on the same frame')
    await send('touchStart',press)
    await send('touchEnd')
    assert.deepEqual(await read('recast'),held)
    const result=await page.evaluate(()=>{
      step(3);step(6);step(3)
      const point=game.player.vault?.impact
      for(let i=0;i<7;i++)step(6)
      return {point,hp:Math.ceil(foe.hp)}
    })
    assert.deepEqual(result.point,held.point)
    assert.equal(held.text,'6 bolts · '+result.hp+' HP')
    assert.deepEqual(errors,[])
    console.log(width,height,'Vault follows staff through held, queued and contact',held.text)
    await page.close()
    return
  }
  for(const [name,x,y,axis] of [['reach',7.3,0,'x'],['fan',3.3,2.9,'y'],['precise',6.55,2.9,'y']]){
    await page.evaluate(([mode,x,y])=>{
      game.settings.skillIndicator=mode==='fan'?'fan':'precise'
      foe.x=game.player.x+x
      foe.y=game.player.y+y
      step()
    },[name,x,y])
    const move=dir=>({...stick,[axis]:stick[axis]+dir*32})
    const expect=async dir=>{
      await page.waitForFunction(([axis,dir])=>game.input.move[axis]*dir>.9,[axis,dir])
      await page.evaluate(()=>step())
      assert.ok(await page.evaluate(([axis,dir,fan])=>centers[0][axis]===centers[1]?.[axis]&&
        (!fan||centers[0][axis]===centers[2]?.[axis])&&
        (centers[0][axis]-game.player[axis])*dir>0,[axis,dir,name==='fan']),name+' release center')
      const text=await page.locator('#status span').first().textContent()
      if(dir>0)assert.match(text,/6 bolts · [0-9]+ HP/)
      else assert.equal(text,name==='reach'?'Out of range at release':'Aim lock breaks')
      if(width===320&&dir>0&&name!=='reach')assert.ok(await page.evaluate(()=>{
        const self=barBoxes.find(b=>b.u===game.player),enemy=barBoxes.find(b=>b.u===foe)
        const portrait=document.querySelector('#portraits button:not([hidden])').getBoundingClientRect()
        const cancel=document.querySelector('#cancelCast').getBoundingClientRect()
        return labelBox&&[enemy,labelBox].every(box=>box.left>=self.right&&box.right<=portrait.left&&
          box.bottom<=cancel.top)&&pickBar((enemy.left+enemy.right)/2,(enemy.top+enemy.bottom)/2,true)?.u===foe
      }),name)
      const desc=await skill.getAttribute('aria-description')
      assert.ok(desc.includes(text),desc)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/vault-steer-'+name+'-'+(dir>0?'in':'out')+'-'+width+'.png'})
      return text
    }
    await send('touchStart',stick)
    await send('touchMove',move(-1))
    await send('touchStart',move(-1),press)
    await send('touchMove',move(-1),aim)
    // The stick may already be pointing left before the skill drag arrives.
    await page.waitForFunction(()=>{step();return !!game.input.skillIndicator})
    await expect(-1)
    await send('touchMove',move(1),aim)
    const preview=await expect(1)
    if(name!=='precise'){
      await send('touchCancel')
      await page.evaluate(()=>step())
      continue
    }
    await send('touchEnd',aim)
    const takeoff=await page.evaluate(()=>{
      step(6);step(2)
      const y=game.player.y
      step(1)
      return {y,origin:game.player.vault?.origin}
    })
    assert.ok(takeoff.y>44)
    assert.equal(takeoff.origin.y,takeoff.y)
    await send('touchEnd')
    const result=await page.evaluate(()=>{
      for(let i=0;i<10;i++)step(6)
      return {hp:Math.ceil(foe.hp),y:game.player.y}
    })
    assert.equal(result.y,takeoff.y)
    assert.equal(preview,'6 bolts · '+result.hp+' HP')
  }
  assert.deepEqual(errors,[])
  console.log(width,height,'Vault range, fan, precise, takeoff, return and volley passed')
  await page.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    if(!process.argv[3]||process.argv[3]==='staff'){
      await check(browser,320,568,true)
      await check(browser,844,390,true)
      if(process.argv[3]==='staff')return
    }
    await check(browser,320,568)
    await check(browser,844,390)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
