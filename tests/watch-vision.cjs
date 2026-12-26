const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function check(browser,flat){
  const page=await browser.newPage({viewport:flat?{width:390,height:844}:{width:1280,height:720},
    hasTouch:flat,isMobile:flat,reducedMotion:flat?'reduce':'no-preference'})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  page.setDefaultTimeout(14000)
  if(flat)await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith('webgl')?null:get.call(this,type,...args)
    }
  })
  await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('    poseActors(t,visible)',`    poseActors(t,visible)
      window.picture={team:game.visionTeam,tick:game.time,camera:game.input.camera.x,
        model:game.heroes.map(u=>!!models.get(u)?.visible),
        fog:[0,1].map(i=>sight.sees(game.bases[i])),markers:[]}`)
    await route.fulfill({response,body})
  })
  await page.route('**/minimap.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('  function marker(u,color){',`  function marker(u,color){
      if(u.hero)window.picture.markers.push(game.heroes.indexOf(u))`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  const press=s=>flat?page.tap(s):page.click(s)
  const vision=()=>flat?press('.watchVision'):page.keyboard.press('v')
  const snap=async name=>{
    if(process.env.CAPTURE)await page.screenshot({path:'.work/watch-vision-'+name+(flat?'-flat':'')+'.jpg'})
  }
  await press('#play')
  await press('.roster button:has-text("Arthur")')
  await page.evaluate(async()=>{
    const {Match}=await import('./game.js')
    Match.prototype.tick=function(dt){
      if(!window.game){
        window.game=this
        // Hold the fixture until Pause, regardless of renderer startup
        // time. The fourth manual step crosses into the next second.
        this.time=121-4*dt
        Object.assign(this.player,{x:46,y:46})
        Object.assign(this.heroes[5],{x:43,y:43})
      }
      if(window.manualTicks)this.time+=dt
    }
  })
  await press('#watchDraft')
  await page.waitForSelector('.watchPause')
  await page.waitForFunction(()=>window.game&&window.picture?.model[0]&&picture.model[5])
  await press('.watchPause')
  await page.waitForFunction(()=>document.querySelector('.watchPause').textContent==='Play')
  await page.evaluate(()=>window.manualTicks=true)
  const step=async()=>{
    const tick=await page.evaluate(()=>picture.tick)
    await press('.watchStep')
    await page.waitForFunction(before=>picture.tick>before,tick)
  }
  async function inspect(team,blue,red,x){
    await page.waitForFunction(side=>picture.team===side,team)
    const shot=await page.evaluate(()=>picture)
    assert.deepEqual(shot.fog,[team!==1,team!==0])
    assert.equal(shot.camera,x)
    for(const [slot,seen] of [[0,blue],[5,red]]){
      assert.equal(shot.markers.includes(slot),seen,JSON.stringify(shot))
      assert.equal(shot.model[slot],seen,JSON.stringify(shot))
      assert.equal(await page.locator('[data-follow="'+slot+'"].missing').count(),Number(!seen))
    }
  }
  await press('[data-follow="5"]')
  await page.waitForFunction(()=>picture.camera===43)
  await inspect(null,true,true,43)
  const tick=await page.evaluate(()=>game.time)
  await vision()
  await inspect(0,true,false,43)
  await snap('brush')
  assert.equal(await page.innerText('.watchFocus small'),'Out of sight')
  await press('.watchScore')
  assert.ok(await page.locator('[data-observe="5"]').isDisabled())
  await press('.watchBoard header button')
  assert.equal(await page.evaluate(()=>game.time),tick)
  await page.evaluate(()=>Object.assign(game.heroes[5],{x:42.9,y:43,hiddenUntil:150}))
  await step()
  await inspect(0,true,false,43)
  await page.evaluate(()=>game.scouts.push({team:0,x:43,y:43,range:2,until:160}))
  await step()
  await inspect(0,true,false,43)
  await page.evaluate(()=>game.heroes[5].hiddenUntil=0)
  await step()
  await inspect(0,true,true,42.9)
  await snap('revealed')
  await press('[data-follow="0"]')
  await page.evaluate(()=>{
    game.scouts.length=0
    Object.assign(game.heroes[5],{x:43,y:43})
  })
  await step()
  await press('[data-follow="5"]')
  await page.waitForSelector('.watchPin')
  await inspect(0,true,false,42.9)
  assert.equal(await page.innerText('.watchClock time'),'02:01.00')
  assert.equal(await page.innerText('.watchStamp'),'Last seen 02:00')
  await snap('last-seen')
  await page.evaluate(()=>{
    game.player.hiddenUntil=180
    game.heroes[5].x=42.9
  })
  await vision()
  await inspect(1,false,true,42.9)
  await snap('red')
  assert.deepEqual(await page.evaluate(()=>[game.concealed(game.player,1),game.concealed(game.heroes[5],0)]),[true,true])
  await press('.watchAuto')
  await page.waitForSelector('.watchTeam[data-team="1"] [aria-pressed=true]')
  await vision()
  await inspect(null,true,true,42.9)
  await vision()
  await page.waitForSelector('.watchTeam[data-team="0"] [aria-pressed=true]')
  await inspect(0,true,false,46)
  assert.equal(await page.getAttribute('.watchAuto','aria-pressed'),'true')
  await press('.watchExit')
  await page.waitForSelector('#watchDraft')
  assert.deepEqual(errors,[])
  await page.close()
  console.log(flat?'Canvas':'WebGL','vision, fog, brush, scouting, stealth, camera, map and Auto passed')
}

async function run(){
  const browser=await launch()
  try{
    await check(browser,false)
    await check(browser,true)
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
