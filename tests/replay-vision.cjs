const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function record(){
  const {Match}=await import('./game.js')
  const {heroes}=await import('./heroes.js')
  const {recordMatch}=await import('./history.js')
  const {beginRecording,captureFrame}=await import('./map-recording.js')
  const g=new Match(heroes.find(h=>h.name==='Arthur')),red=g.heroes[5]
  Object.assign(g.player,{x:46,y:46})
  Object.assign(red,{x:43,y:43})
  beginRecording(g)
  for(let i=1;i<=240;i++){
    g.time=i/30
    if(i===90){
      red.x=43.25
      g.scouts.push({team:0,x:43,y:43,range:2,until:6})
    }
    if(i===91){
      red.x=43
      red.hiddenUntil=5
    }
    if(i===180)g.player.hiddenUntil=9
    captureFrame(g)
  }
  g.time=120
  for(const d of g.defenses.filter(d=>d.team&&d.lane===1).reverse())g.hurt(g.player,d,1e6)
  g.hurt(g.player,g.bases[1],1e6)
  await recordMatch(g)
  await new Promise((resolve,reject)=>{
    const request=indexedDB.open('hok.map-replays',1)
    request.onerror=reject
    request.onsuccess=()=>{
      const db=request.result
      if(!db.objectStoreNames.contains('tracks')){
        db.close()
        return reject(Error('Replay store missing'))
      }
      const read=db.transaction('tracks').objectStore('tracks').get(g.replayKey)
      read.onsuccess=()=>read.result?resolve():reject(Error('Recording missing'))
      read.onerror=reject
      db.close()
    }
  })
}

async function check(browser,flat){
  const page=await browser.newPage({viewport:flat?{width:390,height:844}:{width:1280,height:720},
    hasTouch:true,reducedMotion:flat?'reduce':'no-preference'})
  const errors=[]
  page.setDefaultTimeout(18000)
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  if(flat)await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith('webgl')?null:get.call(this,type,...args)
    }
  })
  const url=process.argv[2]||'http://127.0.0.1:4180/'
  if(!process.argv[2]){
    await page.route('**/field.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('    poseActors(t,visible)',`    poseActors(t,visible)
        window.shot={x:game.input.camera.x,team:game.visionTeam,
          blue:!!models.get(game.heroes[0])?.visible,red:!!models.get(game.heroes[5])?.visible}`)
      await route.fulfill({response,body})
    })
    await page.route('**/minimap.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('  function marker(u,color){',`  function marker(u,color){
        if(u.hero&&ctx.canvas.matches('.trackStage>canvas'))window.drawn.push(u.team)`)
      await route.fulfill({response,body})
    })
    await page.addInitScript(()=>{window.drawn=[]})
    await page.goto(url)
  }else{
    // Seed the same local history format before loading the bundled app.
    await page.route('**/fixture/**',route=>{
      const path=new URL(route.request().url()).pathname.slice('/fixture/'.length)
      return path==='seed.html'?route.fulfill({body:'<!doctype html>',contentType:'text/html'}):
        route.fulfill({path:'web/'+path})
    })
    await page.goto(url+'fixture/seed.html')
  }
  await page.evaluate(record)
  await page.goto(url)
  await page.tap('#history')
  await page.tap('.matchRow')
  await page.tap('[data-panel="5"]')
  const vision=page.locator('.trackVision'),last=page.locator('.trackSeen')
  const enemy=page.locator('[data-track="5"]'),slider=page.locator('.trackTools input')
  const seek=async t=>slider.evaluate((el,t)=>{
    window.drawn=[]
    el.value=t
    el.dispatchEvent(new Event('input'))
    return window.drawn
  },t)
  const capture=async name=>{
    await page.waitForTimeout(100)
    if(process.env.CAPTURE)await page.screenshot({path:'.work/replay-sight-'+name+Number(flat)+'.jpg'})
    const issues=await page.evaluate(()=>{
      const items=[...document.querySelectorAll('.trackTools>*,.trackSeen,.trackAudio,.trackFocus,.trackReturn')]
        .filter(el=>el.getClientRects().length)
      const bounds=items.map(el=>el.getBoundingClientRect())
      return items.filter((el,i)=>{
        const a=bounds[i]
        return a.left<0||a.right>innerWidth+1||a.bottom>innerHeight+1||a.width<10||
          bounds.some((b,j)=>i!==j&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&
            Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)
      }).map(el=>el.className||el.tagName)
    })
    assert.deepEqual(issues,[],name)
  }
  await vision.waitFor()
  assert.equal(await vision.innerText(),'Both')
  await enemy.tap()
  await vision.tap()
  assert.equal(await vision.innerText(),'Blue')
  assert.ok(await enemy.isDisabled())
  assert.equal(await last.innerText(),'No sighting')
  const hidden=await seek(4)
  if(!process.argv[2])assert.deepEqual(hidden,[0,0,0,0,0])
  assert.ok(await enemy.isEnabled())
  assert.equal(await last.innerText(),'Last seen 00:03')
  await capture('map')
  await last.tap()
  assert.equal(+await slider.inputValue(),3)
  assert.ok(await last.isHidden())
  const seen=await seek(3)
  if(!process.argv[2])assert.equal(seen.filter(team=>team===1).length,1)
  await page.tap('.trackView')
  await page.waitForSelector('.trackView[aria-pressed=true]')
  if(!process.argv[2])await page.waitForFunction(()=>window.shot?.red&&shot.x===43.25)
  await capture('reveal')
  await seek(4)
  const pin=page.locator('.trackField .watchPin')
  assert.ok(await pin.isVisible())
  await capture('held')
  if(!process.argv[2])assert.deepEqual(await page.evaluate(()=>shot),{x:43.25,blue:true,red:false,team:0})
  await seek(6.5)
  assert.equal(await last.innerText(),'Last seen 00:05')
  await last.tap()
  assert.ok(Math.abs(+await slider.inputValue()-179/30)<1e-6)
  await seek(1)
  assert.ok(await pin.isHidden())
  assert.ok(await last.isDisabled())
  assert.equal(await last.innerText(),'No sighting')
  await seek(6.5)
  await vision.focus()
  await page.keyboard.press('v')
  assert.equal(await vision.innerText(),'Red')
  assert.ok(await last.isHidden())
  if(!process.argv[2])assert.deepEqual(await page.evaluate(()=>shot),{x:43,blue:false,red:true,team:1})
  await page.tap('.trackView')
  const red=await seek(6.5)
  if(!process.argv[2])assert.deepEqual(red,[1,1,1,1,1])
  await vision.tap()
  assert.equal(await vision.innerText(),'Both')
  assert.equal(await page.locator('[data-track].missing').count(),0)
  await vision.tap()
  await seek(4)
  if(flat){
    for(const [width,height] of [[320,568],[568,320],[740,320]]){
      await page.setViewportSize({width,height})
      await capture('map'+width)
      await page.tap('.trackView')
      await capture('field'+width)
      await page.tap('.trackView')
    }
  }
  await page.tap('#backHistory')
  assert.deepEqual(errors,[])
  await page.close()
  console.log(flat?'Canvas':'WebGL','record, reload, team vision, scouting, last sighting and reverse seek passed')
}
async function run(){
  const browser=await launch()
  try{
    await check(browser,false)
    await check(browser,true)
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
