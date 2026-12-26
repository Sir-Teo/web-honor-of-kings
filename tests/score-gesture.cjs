const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  // Keep the browser's actual touch contacts and capture. Deliver later
  // events to the field as can happen when the toolbar moves.
  await sendTouch.redirect(page,'#score,#pause')
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.evaluate(async()=>{
    const {Match}=await import('./game.js'),tick=Match.prototype.tick
    Match.prototype.tick=function(dt){
      window.game=this
      tick.call(this,dt)
    }
  })
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.game)
  const send=await sendTouch(page)
  const center=async(selector,id=2)=>{
    const r=await page.locator(selector).boundingBox()
    return {id,x:r.x+r.width/2,y:r.y+r.height/2}
  }
  const steering=()=>page.evaluate(()=>game.input.move.x>.9)
  const stick=await center('#stick',1),right={...stick,x:stick.x+32}
  const score=await center('#score'),down={...score,y:score.y+48}
  await send('touchStart',stick)
  await send('touchMove',right)
  await page.waitForFunction(()=>game.input.move.x>.9)
  await send('touchStart',right,score)
  await page.waitForSelector('#liveScore')
  await page.setViewportSize({width,height:height+40})
  await page.waitForFunction(()=>document.querySelector('#score').style.position==='fixed')
  await send('touchMove',right,down)
  await page.waitForFunction(()=>window.forwarded==='pointermove')
  assert.ok(await page.isVisible('#liveScore.showValues'))
  await send('touchMove',right,score)
  await page.waitForSelector('#liveScore:not(.showValues)')
  await send('touchEnd',score)
  assert.ok(await page.isHidden('#liveScore'))
  assert.ok(await steering())

  // An excursion outside Settings cancels even after returning, while
  // a fresh tap deliberately opens the full panel and releases movement.
  const gear=await center('#pause')
  await send('touchStart',right,gear)
  await send('touchMove',right,{...gear,y:gear.y+55})
  await page.waitForFunction(()=>window.forwarded==='pointermove')
  await send('touchMove',right,gear)
  await send('touchEnd',gear)
  assert.ok(await page.isHidden('dialog[open]'))
  assert.ok(await steering())
  await send('touchStart',right,gear)
  await send('touchEnd',gear)
  assert.ok(await page.isVisible('.pauseMenu .liveSettings'))
  assert.ok(await page.evaluate(()=>!game.input.move.x&&!game.input.move.y))
  await send('touchEnd')
  await page.tap('#resume')
  assert.deepEqual(errors,[])
  console.log(width,height,'steering, live score slide, Settings cancel and release passed')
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
