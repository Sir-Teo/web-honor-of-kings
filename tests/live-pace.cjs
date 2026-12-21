// Measure real draw timestamps alongside the live simulation. Leave the
// scheduler, bots, recording, terrain and renderer on their normal paths.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function walkMid(page,touch){
  if(!touch){
    await page.keyboard.down('w')
    await page.keyboard.down('d')
    return
  }
  const aspect=await page.evaluate(async()=>(await import('./battle-projection.js')).groundAspect)
  const b=await page.locator('#stick').boundingBox()
  const x=b.x+b.width/2,y=b.y+b.height/2
  // Project the same ground diagonal onto the tilted view. WebKit has
  // no held touch gesture in Playwright, so drag its stick by pointer.
  if(page.context().browser().browserType().name()==='webkit'){
    // Keep the touch HUD active when the emulated drag starts. A
    // genuine mouse event would switch to desktop and hide the stick.
    await page.evaluate(()=>{
      for(const type of ['pointermove','pointerdown']){
        window.addEventListener(type,e=>{
          if(e.pointerType==='mouse')Object.defineProperty(e,'pointerType',{value:'touch'})
        },{capture:true})
      }
    })
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x+40,y-40*aspect)
  }else{
    const cdp=await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+40,y:y-40*aspect}]})
  }
}

async function measure(page,touch){
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  const press=s=>touch?page.tap(s):page.click(s)
  await press('#play')
  await press('.roster button:has-text("Luban No.7")')
  await page.evaluate(async()=>{
    const {Match}=await import('./game.js'),tick=Match.prototype.tick
    Match.prototype.tick=function(dt){
      const result=tick.call(this,dt)
      window.liveMatch=this
      return result
    }
  })
  await press('.confirm button')
  await page.waitForFunction(()=>window.liveMatch?.time>=1)
  await walkMid(page,touch)
  // Clear the fountain speed trigger before timing ordinary travel.
  await page.waitForFunction(()=>liveMatch.player.x>7)
  const sample=await page.evaluate(async()=>{
    const {tickRate}=await import('./match-clock.js')
    return new Promise(resolve=>{
      let start,first,last,x,y,frames=0,longest=0
      function measure(t){
        if(start==null){
          start=last=t
          first=liveMatch.time
          x=liveMatch.player.x
          y=liveMatch.player.y
        }else{
          longest=Math.max(longest,t-last)
          last=t
          frames++
        }
        const wall=(t-start)/1000
        if(wall<8)return requestAnimationFrame(measure)
        const elapsed=liveMatch.time-first
        const distance=Math.hypot(liveMatch.player.x-x,liveMatch.player.y-y)
        resolve({wall,elapsed,driftTicks:(elapsed-wall)*tickRate,fps:frames/wall,longest,
          distance,unitsPerSecond:distance/wall})
      }
      requestAnimationFrame(measure)
    })
  })
  console.log(touch?'Touch':'Desktop',sample)
  assert.deepEqual(errors,[])
  // Luban with his default Arcana runs at 407. Allow the same two
  // ticks of sampling skew as the clock check, measured in map units.
  assert.ok(Math.abs(sample.distance-4.07*sample.wall)<=2*4.07/30,'Live travel drift exceeds two ticks')
  // Sampling may straddle a tick. Allow one additional tick for a
  // callback observed before the renderer at one end of the interval.
  assert.ok(Math.abs(sample.driftTicks)<=2,'Live clock drift exceeds two ticks')
}

async function run(){
  const browser=await launch()
  try{
    for(const touch of [false,true]){
      const viewport=touch?{width:844,height:390}:{width:1280,height:720}
      const page=await browser.newPage({viewport,hasTouch:touch})
      await measure(page,touch)
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
