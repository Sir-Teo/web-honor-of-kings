// The two thumbs can reverse the predicted outcome without changing
// the skill's bearing or waiting for another simulation tick.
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
      '$&;window.drawn=flat.actors.drawn').replace(/const crosshair=!impact&&precisionPose.*$/m,
      '$&;window.centers=[ringOrigin.y,crosshair?.origin.y]')
    await route.fulfill({response,body})
  })
  await page.route('**/aim-marker.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('function badge(hud,{cx,cy,half},text,color){',
      '$&;window.badge={cx,cy,half,text}')
    await route.fulfill({response,body})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      '[[pick.id,117,105,169,184],[193,166,123,167,142]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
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
        Object.assign(p,{x:46,y:44,level:4,ranks:[1,1,1],silence:20.3})
        window.foe=Object.assign(g.heroes[5],{x:52,y:46.9,ranks:[1,1,1],revealed:50,hp:5000,max:5000})
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("Daji")')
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
  const hint=async(slot,name,expected)=>{
    const frames=await page.evaluate(async()=>{
      const frame=()=>{
        window.badge=null
        step()
        const line=document.querySelector('#status span')
        return {label:window.badge,caption:line.textContent,rect:line.getBoundingClientRect().toJSON()}
      }
      const first=frame()
      await new Promise(requestAnimationFrame)
      return [first,frame()]
    })
    for(const {label,caption,rect} of frames){
      assert.ok(label&&caption.includes(label.text),JSON.stringify({label,caption}))
      const {cx,cy,half}=label
      assert.ok(cx-half>=rect.right+1||cx+half<=rect.left-1||cy-9>=rect.bottom+1||cy+9<=rect.top-1,
        JSON.stringify({name,label,rect}))
    }
    const caption=page.locator('#status span').first(),text=await caption.textContent()
    assert.match(text,expected)
    const desc=await page.locator('.spell.s'+slot).getAttribute('aria-description')
    assert.match(desc,expected)
    assert.ok(await caption.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&r.height>0
    }))
    if(process.env.CAPTURE)await page.screenshot({path:'.work/heart-steer-'+name+'-'+width+'.png'})
    return text
  }
  for(const slot of [1,2]){
    if(slot===2)await page.evaluate(()=>{
      game.player.silence=game.time
      Object.assign(foe,{x:53.9,y:44})
      step()
    })
    const axis=slot===1?'y':'x',point=dir=>({...stick,[axis]:stick[axis]+32*dir})
    const press=await center('.spell.s'+slot,2),aim={...press,x:press.x+32}
    await send('touchStart',stick)
    await send('touchMove',point(-1))
    await send('touchStart',point(-1),press)
    await send('touchMove',point(-1),aim)
    await page.waitForFunction(axis=>game.input.move[axis]<-.9&&!document.querySelector('#cancelCast').hidden,axis)
    await hint(slot,'out-'+slot,slot===1?/Aim lock breaks/:/3 hearts · −/)
    if(slot===1)assert.ok(await page.evaluate(()=>centers[0]<game.player.y&&centers[0]===centers[1]))
    await send('touchMove',point(1),aim)
    await page.waitForFunction(axis=>game.input.move[axis]>.9,axis)
    await hint(slot,'in-'+slot,slot===1?/Charm 1\.5s/:/5 hearts · −/)
    if(slot===1)assert.ok(await page.evaluate(()=>centers[0]>game.player.y&&centers[0]===centers[1]))
    await send('touchCancel')
    await page.evaluate(()=>step())
  }
  await page.evaluate(()=>{
    game.player.silence=game.time+.3
    foe.x=54
    if(!game.cast(foe,1,{x:1,y:0}))throw Error('Blade Tempest unavailable')
    step()
  })
  const fire=await center('.spell.s2',2)
  await send('touchStart',fire)
  await hint(2,'wait',/No target at cast/)
  await page.evaluate(()=>game.player.silence=game.time)
  const text=await hint(2,'dash',/1 heart · −\d+ HP/)
  await send('touchEnd')
  const loss=await page.evaluate(()=>{
    for(let n=0;n<10;n++)step(6)
    return Math.round(foe.max-foe.hp)
  })
  assert.ok(text.includes('−'+loss+' HP'),text+' vs '+loss)
  assert.deepEqual(errors,[])
  console.log(width,height,'Charm, moving draws and Tempest passed',text)
  await page.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    await check(browser,320,568)
    await check(browser,844,390)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
