// Scout and signal while steering, including when a toolbar changes
// the layout and subsequent events arrive on the battlefield.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
  p.setDefaultTimeout(10000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await sendTouch.redirect(p,'#mini,#expandMap,#cameraShift,.teammate,#directSignals button')
  await p.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({cameraShift:true})))
  await p.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('function measureHud(){',
      '$& window.obstacles=()=>barControls')
      .replace('camera.lookAt(cx,0,cy)','$&;window.onDraw?.()')
    await route.fulfill({response,body})
  })
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await p.tap('#play')
  await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    Match.prototype.tick=function(){
      if(window.g)return
      const g=window.g=this
      g.time=48
      Object.assign(g.player,{x:50,y:50})
    }
  })
  await p.tap('.confirm button')
  await p.waitForFunction(()=>window.g?.audioView&&window.obstacles)
  const send=await sendTouch(p)
  const point=async(sel,id=2)=>{
    const b=await p.locator(sel).first().boundingBox()
    return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  const shift=enabled=>p.evaluate(async enabled=>{
    const s=document.documentElement.style
    s.setProperty('--safe-insets',enabled?'10px 18px 8px 12px':'')
    s.setProperty('--safe-width',enabled?'calc(100vw - 30px)':'')
    s.setProperty('--safe-height',enabled?'calc(100dvh - 18px)':'')
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  },enabled)
  const eyeClear=()=>{
    const eye=document.querySelector('#cameraShift').getBoundingClientRect()
    return obstacles().some(b=>['left','right','top','bottom'].every(k=>Math.abs(b[k]-eye[k])<.1))
  }
  const stick=await point('#stick',1),right={...stick,x:stick.x+32}
  const move=async(...points)=>{
    await p.evaluate(()=>window.forwarded=null)
    await send('touchMove',right,...points)
    await p.waitForFunction(()=>window.forwarded==='pointermove')
  }
  const mini=await point('#mini'),home=await p.locator('#mini').boundingBox()
  await send('touchStart',stick)
  await send('touchMove',right)
  await send('touchStart',right,mini)
  await p.waitForFunction(()=>g.input.move.x>.9&&!!g.input.camera)
  await shift(true)
  assert.deepEqual(await p.locator('#mini').boundingBox(),home)
  const pan={...mini,x:mini.x+home.width*.2}
  await move(pan)
  assert.ok(await p.evaluate(()=>Math.abs(g.input.camera.x-70)<1),'map lost the scouting finger')

  // The third finger uses the original map even after scouting ends.
  const plus=await point('#expandMap',3),mark={...mini,id:3,x:mini.x-home.width*.07}
  await send('touchStart',right,pan,plus)
  await move(pan,mark)
  await p.waitForSelector('#quickSignals')
  await send('touchEnd',pan)
  assert.ok(await p.evaluate(()=>!g.input.camera&&g.input.move.x>.9))
  assert.deepEqual(await p.locator('#mini').boundingBox(),home)
  await send('touchEnd',mark)
  assert.ok(await p.evaluate(()=>Math.abs(g.call?.x-43)<1&&g.input.move.x>.9))
  assert.ok(await p.isHidden('#quickSignals'))
  assert.notDeepEqual(await p.locator('#mini').boundingBox(),home)
  await shift(false)

  const ally=await point('.teammate')
  await send('touchStart',right,ally)
  assert.ok(await p.evaluate(()=>!!g.input.camera?.hero))
  await send('touchEnd',ally)
  assert.ok(await p.evaluate(()=>!g.input.camera&&g.input.move.x>.9))
  assert.ok(await p.isHidden('#allyPeek'))

  const eye=await point('#cameraShift'),drag={...eye,x:eye.x+34}
  assert.ok(await p.evaluate(eyeClear),'health bars must clear the camera button')
  await send('touchStart',right,eye)
  await move(drag)
  await shift(true)
  assert.deepEqual(await point('#cameraShift'),eye)
  assert.ok(await p.evaluate(eyeClear))
  assert.ok(await p.evaluate(()=>g.input.cameraOffset?.x>.5&&g.input.move.x>.9))
  // A release invalidates the cached rectangles. Inspect the first draw
  // after the lift, even if the browser holds back animation frames.
  await p.evaluate(()=>{
    window.onDraw=()=>{
      if(document.querySelector('#cameraShift.engaged'))return
      window.firstRects=obstacles()
      window.onDraw=null
    }
  })
  await send('touchEnd',drag)
  await p.waitForFunction(()=>!!window.firstRects)
  assert.notDeepEqual(await point('#cameraShift'),eye)
  assert.ok(await p.evaluate(()=>{
    const eye=document.querySelector('#cameraShift').getBoundingClientRect()
    return firstRects.some(b=>['left','right','top','bottom'].every(k=>Math.abs(b[k]-eye[k])<.1))
  }),'health bar exclusion must follow the released button')
  const offset=await p.evaluate(()=>g.input.cameraOffset)
  const reset=await point('#cameraShift')
  await send('touchStart',right,reset)
  await move({...reset,x:reset.x-32})
  await send('touchCancel')
  assert.deepEqual(await p.evaluate(()=>g.input.cameraOffset),offset)
  assert.ok(await p.evaluate(()=>!g.input.move.x&&!g.input.camera))
  await send('touchStart',reset)
  await send('touchEnd')
  assert.ok(await p.evaluate(()=>!g.input.cameraOffset))
  assert.deepEqual(errors,[])
  console.log(width,height,'scouting, signals, ally view and camera shift stay independent of steering')
  await p.close()
}
async function run(){
  const browser=await launch()
  try{
    await check(browser,844,390)
    await check(browser,390,844)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
