// The two thumbs can reverse the predicted outcome without changing
// the skill's bearing or waiting for another simulation tick.
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  if(process.env.CAPTURE)await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn')
    await route.fulfill({response,body})
  })
  await page.route('**/aim-marker.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('function badge(hud,{cx,cy,half},text,color){',
      "$&;if(text.endsWith(' HP'))window.damage={cx,cy,half,text}")
    await route.fulfill({response,body})
  })
  if(width===320)await page.route('**/health.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('function clearBars(){',
      '$& window.barBoxes=targets;window.pickBar=pickBar')
    await route.fulfill({response,body})
  })
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.step){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.step=(n=0)=>{nextHud=0;frame(last+n*1000/tickRate)}
        // Draw on the first Whirl drag before ResizeObserver can measure
        // the newly exposed controls. Also check the following held frame.
        root.addEventListener('pointermove',()=>{
          if(previewSlot!==1||cancel.hidden||window.firstDamage)return
          window.damage=null
          step()
          window.firstDamage={...window.damage}
        },{capture:true})
        Object.assign(g.settings,{holdSkillInfo:false,leadAim:false,autoAttack:false,edgeCancel:false})
        g.time=20
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        Object.assign(p,{x:46,y:44,level:4,ranks:[1,1,1],silence:20.3})
        window.foe=Object.assign(g.heroes[5],{x:53.2,y:44,revealed:50,hp:5000,max:5000})
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("Arthur")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.evaluate(()=>step())
  if(process.env.CAPTURE)await page.waitForFunction(()=>{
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
  const forward={...stick,x:stick.x+32},back={...stick,x:stick.x-32}
  let held
  for(const [slot,distance,active,reversed] of [
    [2,8.8,'Hit in','Out of range at release'],
    [1,3.7,'First hit · 1 target','No visible hit'],
    [0,7.2,'No dash · Attack within 3s','Dash · Attack within 3s']
  ]){
    await page.evaluate(d=>{foe.x=game.player.x+d;step()},distance)
    const skill='.spell.s'+slot,press=await center(skill,2),aim={...press,x:press.x+32}
    const expect=async (dir,text)=>{
      await page.waitForFunction(dir=>game.input.move.x*dir>.9,dir)
      if(slot===1&&dir===1){
        await page.waitForFunction(()=>window.firstDamage)
        if(process.env.CAPTURE)await page.screenshot({path:'.work/arthur-whirl-first-'+width+'.png'})
        const cancel=await page.locator('#cancelCast').boundingBox()
        const wheel=await page.locator('#skillWheel').boundingBox()
        const markers=await page.evaluate(async()=>{
          await new Promise(requestAnimationFrame)
          window.damage=null
          step()
          return [window.firstDamage,window.damage]
        })
        for(const {cx,cy,half,text} of markers){
          assert.match(text,/^−[0-9]+ HP$/)
          for(const b of [cancel,wheel])assert.ok(cx+half<=b.x||cx-half>=b.x+b.width||
            cy+9<=b.y||cy-9>=b.y+b.height,JSON.stringify({cx,cy,half,b}))
        }
      }else await page.evaluate(()=>step())
      if(width===320)assert.ok(await page.evaluate(()=>{
        const self=barBoxes.find(b=>b.u===game.player),enemy=barBoxes.find(b=>b.u===foe)
        const portrait=document.querySelector('#portraits button:not([hidden])').getBoundingClientRect()
        const y=(enemy.top+enemy.bottom)/2
        return self.right<=enemy.left&&enemy.right<=portrait.left&&
          [enemy.left+2,(enemy.left+enemy.right)/2].every(x=>pickBar(x,y,true)?.u===foe)
      }),JSON.stringify({slot,dir}))
      const caption=page.locator('#status span').first()
      const message=await caption.textContent()
      assert.ok(message.includes(text),message+' expected '+text)
      const desc=await page.locator(skill).getAttribute('aria-description')
      assert.ok(desc.includes(!slot&&dir===1?'No dash · ':text),desc)
      assert.ok(await caption.evaluate(el=>{
        const r=el.getBoundingClientRect()
        return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&r.height>0
      }))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/arthur-steer-'+slot+'-'+(dir===1?'in':'out')+'-'+width+'.png'})
    }
    held=aim
    await send('touchStart',stick)
    await send('touchMove',forward)
    await send('touchStart',forward,press)
    await send('touchMove',forward,aim)
    await expect(1,active)
    await send('touchMove',back,aim)
    await expect(-1,reversed)
    if(slot){
      await send('touchCancel')
      await page.evaluate(()=>step())
    }
  }
  const preview=await page.evaluate(()=>{
    const {origin,end}=game.input.dashPath
    return {x:origin.x,end}
  })
  await send('touchEnd',held)
  assert.ok(await page.evaluate(()=>game.input.bufferedSkill?.i===0))
  const launch=await page.evaluate(()=>{
    step(6);step(2)
    const x=game.player.x
    step(1)
    return {x,end:game.player.chargeDash?.to}
  })
  assert.ok(launch.x<46)
  assert.deepEqual(launch,preview)
  await send('touchEnd')
  await page.evaluate(()=>step(6))
  assert.ok(await page.evaluate(end=>Math.hypot(game.player.x-end.x,game.player.y-end.y)<1e-7,launch.end))
  assert.deepEqual(errors,[])
  console.log(width,height,'Arthur steering, range and queued Charge landing passed')
  await page.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    await check(browser,844,390)
    await check(browser,320,568)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
