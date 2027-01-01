const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'

async function run(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(webgl?50000:18000)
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
        g.settings.leadAim=true
        Object.assign(p,{x:49.5,y:50,level:4,ranks:[1,1,1],nextShop:100})
        Object.assign(g.heroes[1],{x:43,y:54,recall:36,nextShop:100,revealed:100})
        window.draw=n=>frame(last+n*1000/tickRate)
      }`)
    await route.fulfill({response,body})
  })
  await require('./flight-fixture.js').serveFlightFixture(p)
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await p.tap('#solo')
  await p.tap('.roster button:has-text("Garuda")')
  await p.tap('#practice')
  await p.tap('.opponents [value="167"]')
  await p.tap('.practicePicker .gold')
  await p.waitForFunction(()=>!!window.draw)
  await p.waitForLoadState('networkidle')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  await p.evaluate(async()=>{
    const {lateFlight}=await import('./flight-fixture.js')
    lateFlight(game.heroes[1],game.time+.65,6)
    draw(0)
  })
  const step=n=>p.evaluate(async n=>{
    await new Promise(requestAnimationFrame)
    draw(n)
    const v=game.heroes[1]
    return {hint:document.querySelector('.spell.s2').getAttribute('aria-description'),
      caption:document.querySelector('#status span').textContent,flight:!!v.nimbus,taken:Math.round(v.taken)}
  },n)
  const drag=await skillGesture(p,p.locator('.spell.s2'),true)
  await drag.down()
  const held=await step(0)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/volley-nimbus-'+width+'.png'})
  await drag.move(44)
  const away=await step(0)
  await drag.move(0)
  const back=await step(0)
  await drag.up()
  for(let n=0;n<4;n++)await step(6)
  const live=await step(2)
  const first=await step(1)
  for(let n=0;n<3;n++)await step(6)
  const end=await step(3)
  const label='Next 15 arrows · Wukong · 15 hits · −856 HP'
  assert.ok(held.hint.includes(label))
  assert.equal(held.caption,'Next 15 arrows · 15 hits')
  assert.equal(away.caption,'Next 15 arrows · 0 hits')
  assert.doesNotMatch(away.hint,/Wukong/)
  assert.deepEqual(back,held)
  assert.ok(live.hint.includes(label))
  assert.equal(live.flight,true)
  assert.equal(live.taken,0)
  assert.equal(first.flight,false)
  assert.equal(first.taken,57)
  assert.equal(end.taken,856)
  console.log(width,height,held.hint,end.taken)
  assert.deepEqual(errors,[])
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[844,390]]:[[740,320],[320,568]])await run(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
