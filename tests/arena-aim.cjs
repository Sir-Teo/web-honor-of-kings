const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const webgl=process.env.WEBGL==='1'

async function run(browser,width,height){
  const flick=width>height
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.setDefaultTimeout(webgl?50000:18000)
  const press=s=>p.tap(s)
  await p.addInitScript(()=>{
    let seed=83
    Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  })
  await require('./watch-cast-areas.cjs')(p)
  await p.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.draw){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.bot=g.defend=()=>{}
        g.time=30
        g.wave=Infinity
        g.settings.autoBuy=g.settings.autoAttack=g.settings.holdSkillInfo=false
        Object.assign(p,{x:45,y:50,level:4,common:'flash',ranks:[1,1,1],nextShop:100})
        Object.assign(g.heroes[5],{x:${flick?59.38:59.5},y:50,hp:5000,max:5000,nextShop:100,revealed:100})
        if(!g.cast(p,2,{x:1,y:0,distance:5}))throw Error('launch')
        for(let i=0;i<54;i++)g.tick(1/30)
        window.draw=n=>frame(last+n*1000/tickRate)
      }`)
    await route.fulfill({response,body})
  })
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#play')
  await press('.roster button:has-text("Lu Bu")')
  await press('.confirm button')
  await p.waitForFunction(()=>!!window.draw)
  await p.waitForLoadState('networkidle')

  const step=n=>p.evaluate(async n=>{
    await new Promise(requestAnimationFrame)
    draw(n)
    const hint=id=>document.querySelector(id).getAttribute('aria-description')
    return {x:game.player.x,t:game.time,sweep:hint('.spell.s2'),flash:hint('#common'),marks:castMarks()}
  },n)
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  const land=await step(0)
  assert.match(land.sweep,/Sweep in 0\.3s · No visible hit/)
  const client=await p.context().newCDPSession(p)
  const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  const center=async (name,id)=>{
    const b=await p.locator(name).boundingBox()
    return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  const a=await center('#common',1),flash={...a,x:a.x+42}
  await send('touchStart',a)
  await send('touchMove',flash)
  const aimed=await step(0)
  assert.match(aimed.flash,/No visible hit/)
  const stick=await center('#stick',2),right={...stick,x:stick.x+38}
  await send('touchStart',flash,stick)
  await send('touchMove',flash,right)
  const result=await step(0)
  assert.match(result.flash,/Sweep in 0\.3s.*−[0-9]+ HP/)
  assert.doesNotMatch(result.sweep??'',/Sweep in/)
  const caption=await p.evaluate(()=>{
    const hint=document.querySelector('#status span')
    const box=hint.getBoundingClientRect(),wheel=document.querySelector('#skillWheel').getBoundingClientRect()
    const dx=Math.max(0,Math.abs(box.x+box.width/2-wheel.x-wheel.width/2)-box.width/2)
    const dy=Math.max(0,Math.abs(box.y+box.height/2-wheel.y-wheel.height/2)-box.height/2)
    return {text:hint.textContent,gap:Math.hypot(dx,dy)-wheel.width/2,top:box.top}
  })
  assert.match(caption.text,/Sweep in 0\.3s/)
  assert.ok(caption.gap>=0&&caption.top>=0,JSON.stringify(caption))
  if(process.env.CAPTURE)await p.screenshot({path:'.work/sweep-damage-'+width+'.png'})
  const sweep=frame=>frame.marks.find(m=>Math.abs(m.r-5.3)<.01)
  const held=sweep(result)
  assert.ok(held.x>4.8)
  // A second finger can finish steering before the Flash finger lifts.
  // Only one walk remains, already enough to reach the nearer target.
  await send('touchEnd',right)
  const lifted=await step(0)
  const short=sweep(lifted)
  assert.ok(short.x>4.1&&short.x<4.2,JSON.stringify(short))
  if(flick)assert.equal(lifted.flash,result.flash)
  else assert.match(lifted.flash,/No visible hit/)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/sweep-flick-'+width+'.png'})
  if(!flick){
    await send('touchStart',flash,stick)
    await send('touchMove',flash,right)
    assert.equal((await step(0)).flash,result.flash)
  }
  const zone=flick?short:held
  await send('touchEnd',flash)
  const after=await step(0)
  assert.ok(after.sweep.startsWith(result.flash))
  assert.doesNotMatch(after.flash??'',/Sweep in/)
  const walked=await step(1)
  if(flick)assert.ok(Math.abs(walked.x-50-short.x)<.01)
  await step(4)
  const late=await step(3)
  assert.match(late.sweep,/Sweep in 0\.03s/)
  const done=await step(1)
  assert.doesNotMatch(done.sweep??'',/Sweep in/)
  const hit=await p.evaluate(()=>({center:game.fx.find(f=>f.halberd==='sweep')?.p.x,hp:game.heroes[5].hp,arena:game.player.arena.center.x}))
  assert.ok(result.flash.includes('−'+Math.round(5000-hit.hp)+' HP'))
  assert.equal(hit.arena,50)
  assert.ok(hit.hp<5000)
  assert.ok(Math.abs(hit.center-50-zone.x)<.01)
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas',flick?'flick':'resumed',result.flash,'matched contact')
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[844,390]]:[[740,320],[390,844],[320,568]])await run(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
