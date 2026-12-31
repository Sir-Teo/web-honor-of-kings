const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function record(surrender){
  const {Match}=await import('./game.js')
  const {heroes}=await import('./heroes.js')
  const {recordMatch}=await import('./history.js')
  const {beginRecording,captureFrame}=await import('./map-recording.js')
  const {advanceVote,propose}=await import('./surrender.js')
  const g=new Match(heroes.find(h=>h.name==='Arthur'))
  beginRecording(g)
  g.time=360
  if(surrender){
    g.score=[1,18]
    propose(g)
  }else{
    for(const d of g.defenses.filter(d=>d.team&&d.lane===1).reverse())g.hurt(g.player,d,1e6)
    Object.assign(g.player,{x:g.bases[1].x-3,y:g.bases[1].y+3})
  }
  for(let i=0;i<180;i++){
    g.time=360+i/30
    advanceVote(g)
    captureFrame(g)
  }
  g.time=366
  if(surrender)advanceVote(g)
  else g.hurt(g.player,g.bases[1],1e6)
  if(g.winner!==+surrender)throw Error('Fixture did not finish')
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
  return g.bases[1-g.winner].x
}

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,surrender,flat,reduced,missing] of [
      [1280,720,false,false],[844,390,true,true],[320,568,true,false,true],[740,320,false,false,false,true]
    ]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'})
      const errors=[]
      page.setDefaultTimeout(15000)
      page.on('pageerror',e=>errors.push(e.stack))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(flat)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      let loads=0
      await page.route(/crystal[01]-dead\.json$/,route=>{
        loads++
        return missing?route.abort():route.continue()
      })
      await page.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('    poseActors(t,visible)',`
          window.shot={visible:endingScene.visible,age:ending,zoom:camera.zoom,x:game.input.camera?.x,
            winner:game.winner,model:props['crystal'+(1-game.winner)]?.visible}
          if(ending!=null)window.seen=true
          poseActors(t,visible)`)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const base=await page.evaluate(record,surrender)
      await page.reload()
      await page.tap('#history')
      await page.tap('.matchRow')
      await page.tap('[data-panel="5"]')
      const play=page.locator('.trackPlay'),slider=page.locator('.trackTools input')
      const speed=page.locator('.trackTools select:first-of-type'),jump=page.locator('.trackTools select:last-child')
      const panel=page.locator('.trackFinish'),watch=panel.locator('button')
      const seek=t=>slider.evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t)
      const capture=async name=>{
        if(process.env.CAPTURE)await page.screenshot({path:'.work/replay-end-'+width+'-'+name+'.jpg'})
        const bounds=await page.evaluate(()=>{
          const field=document.querySelector('.trackStage>canvas:not([hidden]),.trackField:not([hidden])').getBoundingClientRect()
          const panel=document.querySelector('.trackFinish'),b=panel.getBoundingClientRect()
          return b.width>0&&b.left>=field.left-1&&b.right<=field.right+1&&b.bottom<=field.bottom+1&&
            b.top>=field.top-1&&panel.scrollWidth<=panel.clientWidth+1
        })
        assert.ok(bounds,width+' '+name)
      }
      await play.waitFor()
      await play.focus()
      await page.keyboard.press('End')
      assert.equal(await play.textContent(),'Restart')
      assert.equal(await panel.locator('strong').innerText(),surrender?'Defeat':'Victory')
      assert.equal(await panel.locator('span').textContent(),surrender?'Your team surrendered · 4 votes':'Arthur destroyed the red crystal')
      await capture('map')
      await page.tap('.trackView')
      await page.waitForSelector('.trackView[aria-pressed=true]')
      await capture('static')
      assert.equal(await page.evaluate(()=>!!window.seen),false)
      // Hold the title until accelerated playback has already stopped.
      let release
      const ready=new Promise(resolve=>{release=resolve})
      if(width===1280)await page.route('**/ending-victory-title.png',async route=>{
        await ready
        await route.continue()
      })
      await watch.tap()
      assert.ok(+await slider.inputValue()>=362)
      assert.equal(await page.evaluate(()=>shot.x),base)
      await speed.selectOption('4')
      await watch.waitFor()
      assert.equal(await play.textContent(),'Restart')
      assert.equal(+await slider.inputValue(),366)
      assert.equal(loads,reduced?0:1)
      const cinematic=!reduced&&!missing
      assert.equal(await page.evaluate(()=>!!window.seen),cinematic)
      if(cinematic){
        const shot=await page.evaluate(()=>window.shot)
        assert.ok(shot.visible&&shot.model)
        assert.equal(shot.winner,+surrender)
        assert.equal(shot.age,2.65)
        if(width===1280)assert.ok(await page.locator('#endBanner').isHidden())
        release()
        await page.locator('#endBanner').waitFor()
      }
      await capture('field')
      await seek(364)
      assert.ok(await panel.isHidden())
      assert.equal(await page.locator('#endBanner').count(),0)
      assert.deepEqual(await page.evaluate(()=>[shot.visible,shot.zoom,shot.winner]),[false,1,null])
      await speed.selectOption('1')
      await jump.selectOption({index:await jump.locator('option').count()-1})
      assert.equal(await page.evaluate(()=>shot.x),base)
      if(cinematic){
        await seek(365.9)
        await play.tap()
        await page.waitForSelector('.showEnding')
        await play.tap()
        assert.equal(await play.textContent(),'Play')
        const age=await page.evaluate(()=>shot.age)
        await page.waitForTimeout(120)
        assert.equal(await page.evaluate(()=>shot.age),age)
        await play.tap()
        await page.waitForFunction(age=>shot.age>age,age)
        await page.tap('.trackView')
        assert.ok(await panel.isVisible())
        assert.equal(await play.textContent(),'Restart')
        await play.tap()
        assert.ok(await panel.isHidden())
        assert.ok(+await slider.inputValue()<5)
      }
      assert.deepEqual(errors,[])
      console.log(width,flat?'Canvas':'WebGL',surrender?'surrender':'crystal',reduced?'reduced':missing?'missing':'cinematic','passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
