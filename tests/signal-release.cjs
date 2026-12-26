const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  // Deliver real touch samples between paints, with a moving player.
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.time=120
        g.settings.autoAttack=false
        Object.assign(p,{x:50,y:50})
        window.advance=n=>frame(last+n*1000/30)
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.advance)
  const send=await sendTouch(page)
  const center=async (selector,id=2)=>{
    const b=await page.locator(selector).boundingBox()
    return {id,x:b.x+b.width/2,y:b.y+b.height/2}
  }
  const at=n=>page.evaluate(n=>window.at=n,n)
  const draw=ticks=>page.evaluate(ticks=>{
    while(ticks>6){advance(6);ticks-=6}
    advance(ticks)
    window.at=0
    return Math.round(game.time*30)
  },ticks)
  const local=async(type,tick)=>{
    const result=await page.evaluate(()=>{
      const {call,player,input}=game
      return [call?.type,Math.round(call?.at*30),!!call?.local,call?.x===player.x&&call?.y===player.y,input.move.x>.9]
    })
    assert.deepEqual(result,[type,tick,true,true,true])
  }
  const initial=await draw(2)
  const stick=await center('#stick',1),thumb={...stick,x:stick.x+32}
  const gather=await center('[data-ping=gather]'),retreat=await center('[data-ping=retreat]')
  await send('touchStart',stick)
  await send('touchMove',thumb)
  await at(1.5)
  await send('touchStart',thumb,gather)
  await at(6.5)
  await send('touchEnd',gather)
  await local('gather',initial+6)
  assert.ok(await page.evaluate(()=>game.call.x>50.5))

  // Two ticks left on the one-second cooldown. A press made too early
  // stays inert even if released late. A fresh press needs no new draw.
  const last=await draw(34)
  assert.equal(last,initial+34)
  await at(.5)
  await send('touchStart',thumb,retreat)
  await at(2.5)
  await send('touchEnd',retreat)
  assert.equal(await page.evaluate(()=>game.call.type),'gather')
  await at(3.5)
  await send('touchStart',thumb,retreat)
  await at(5.5)
  await send('touchEnd',retreat)
  await local('retreat',last+5)

  // A command from the + strip also marks the player at lift.
  const ready=await draw(36)
  const plus=await center('#expandMap')
  await send('touchStart',thumb,plus)
  await send('touchMove',thumb,{...plus,x:plus.x+20})
  await page.waitForSelector('#quickSignals')
  const caution=await center('[data-quick=caution]')
  await send('touchMove',thumb,caution)
  await at(4.5)
  await send('touchEnd',caution)
  await local('caution',ready+4)
  if(width===740){
    // The scouting finger can lift while the signal thumb stays over
    // the shared edge of Retreat and Assemble and the stick keeps moving.
    const tick=await draw(36),scout=await center('#mini',3)
    const roundedX=()=>page.evaluate(()=>window.addEventListener('pointerup',e=>
      Object.defineProperty(e,'clientX',{value:Math.round(e.clientX)}),{capture:true,once:true}))
    await send('touchStart',thumb,scout)
    await send('touchStart',thumb,scout,plus)
    await send('touchMove',thumb,scout,caution)
    await page.waitForSelector('#quickSignals')
    const box=await page.locator('[data-quick=gather]').boundingBox()
    const edge={id:plus.id,x:box.x,y:box.y+box.height/2}
    const selected=()=>page.locator('#quickSignals .over').evaluateAll(row=>row.map(el=>el.dataset.quick))
    await send('touchMove',thumb,scout,edge)
    await page.waitForSelector('[data-quick=gather].over')
    assert.deepEqual(await selected(),['gather'])
    assert.ok(await page.evaluate(()=>game.input.camera&&game.input.move.x>.9))
    await send('touchEnd',scout)
    assert.ok(await page.evaluate(()=>!game.input.camera&&game.call.type==='caution'))
    // Model a browser that rounds a subpixel lift to the nearest CSS pixel.
    const back={...edge,x:edge.x-.25,y:edge.y-3}
    await send('touchMove',thumb,back)
    await page.waitForSelector('[data-quick=retreat].over')
    assert.deepEqual(await selected(),['retreat'])
    await roundedX()
    await at(2.5)
    await send('touchEnd',back)
    await local('retreat',tick+2)

    // The direct signal map also has fractional edges. Scouting and
    // steering stay active while the marking finger lifts at either edge.
    await send('touchStart',thumb,scout)
    for(const inside of [true,false]){
      await draw(36)
      const before=await page.evaluate(()=>game.call.at)
      await send('touchStart',thumb,scout,gather)
      await send('touchMove',thumb,scout,{...gather,x:gather.x-30})
      await page.waitForSelector('#pingTarget')
      const b=await page.locator('#pingTarget canvas').boundingBox()
      const within=x=>x>=b.x&&x<=b.x+b.width
      const x=[b.x-.05,b.x+.05,b.x+b.width-.05,b.x+b.width+.05]
        .find(x=>within(x)===inside&&within(Math.round(x))!==inside)
      assert.ok(x,JSON.stringify(b))
      const spot={id:gather.id,x,y:Math.round(b.y+b.height/2)}
      await send('touchMove',thumb,scout,spot)
      assert.equal(await page.locator('#pingTarget i').isVisible(),inside)
      await roundedX()
      await send('touchEnd',spot)
      assert.ok(await page.evaluate(()=>game.input.camera&&game.input.move.x>.9))
      if(inside)assert.ok(await page.evaluate(x=>game.call.type==='gather'&&!game.call.local&&Math.abs(game.call.x-x)<1,(x-b.x)*100/b.width),
        'a rounded lift dropped the visible marker')
      else assert.equal(await page.evaluate(()=>game.call.at),before,'a rounded lift sent a canceled call')
    }
    await send('touchEnd',scout)

    // A fractional expanded map edge can also round a held signal in
    // or out. Keep the preview on lift and leave steering in control.
    await draw(36)
    await send('touchStart',thumb,plus)
    await send('touchEnd',plus)
    const map=page.locator('#signalMap canvas')
    await map.waitFor()
    await map.evaluate(el=>{
      const {x}=el.getBoundingClientRect()
      el.style.translate=(Math.floor(x)+.75-x)+'px'
    })
    const b=await map.boundingBox()
    const call=await center('[data-call=retreat]')
    for(const inside of [false,true]){
      const spot={id:call.id,x:b.x+(inside?5:-.1),y:Math.round(b.y+b.height/2)}
      await send('touchStart',thumb,call)
      await send('touchMove',thumb,spot)
      await draw(1)
      assert.equal(await page.locator('#signalMap small').textContent(),inside?'Retreat':'Release to cancel')
      await roundedX()
      await send('touchEnd',spot)
      assert.equal(await map.isVisible(),!inside,'rounded release changed the preview')
      assert.ok(await page.evaluate(()=>game.input.move.x>.9))
    }
    assert.ok(await page.evaluate(()=>game.call.type==='retreat'&&!game.call.local))
  }
  await send('touchEnd')
  assert.deepEqual(errors,[])
  console.log(width,height,'direct call position, cooldown and + command while steering passed')
  await page.close()
}
async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    await check(browser,740,320)
    await check(browser,320,568)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
