// Drive just the resolution controller with synthetic slow and fast draws.
// Pointer capture, combat, rendering and the HUD use real browser time.
const launch=require('./launch-browser.cjs')
const holdJoystick=require('./hold-joystick.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:3,isMobile:true,hasTouch:true})
    page.setDefaultTimeout(15000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/mobile-resolution.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('function sample(now){',
        'function sample(now){now=window.testClock=(window.testClock||0)+(window.interval||16)')
      await route.fulfill({response,body})
    })
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.tap('#play')
    await page.locator('.stage[aria-busy=false] canvas').waitFor()
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        window.game=this
        return tick.call(this,dt)
      }
    })
    await page.tap('.confirm button')
    await page.waitForFunction(()=>window.game?.time>.1)
    const sizes=()=>page.evaluate(()=>{
      const ground=document.querySelector('[data-layer=ground]')
      return {world:world.width*world.height,hud:overlay.width*overlay.height,
        ground:ground.width*ground.height,view:[world.clientWidth,world.clientHeight]}
    })
    const full=await sizes()
    assert.equal(full.world,full.hud)
    assert.deepEqual(full.view,[844,390])
    const release=await holdJoystick(page,42,0)
    await page.waitForFunction(()=>game.input.move.x>.9)
    await page.evaluate(()=>window.interval=50)
    await page.waitForFunction(()=>world.width<innerWidth*1.2)
    const reduced=await sizes()
    assert.ok(reduced.world<full.world*.46&&reduced.ground<full.ground*.46)
    assert.equal(reduced.hud,full.hud)
    assert.deepEqual(reduced.view,full.view)
    assert.ok(await page.evaluate(()=>game.input.move.x>.9))
    await release()
    await page.waitForFunction(()=>!game.input.move.x)
    await page.setViewportSize({width:390,height:844})
    await page.waitForFunction(()=>world.clientWidth===390&&world.height>world.width)
    assert.deepEqual((await sizes()).view,[390,844])
    await page.evaluate(()=>window.interval=16)
    await page.waitForFunction(()=>world.width===overlay.width&&world.height===overlay.height,null,{timeout:30000})
    const restored=await sizes()
    assert.equal(restored.world,full.world)
    assert.deepEqual(errors,[])
    console.log('3× touch display, joystick, rotation and recovery',full,reduced,restored)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
