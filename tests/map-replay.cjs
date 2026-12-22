const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true,reducedMotion:'reduce'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    p.setDefaultTimeout(10000)
    await p.addInitScript(()=>{
      const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
      proto.drawImage=function(img,...args){
        if(this.canvas.width===720&&img.src?.endsWith('/map-support-coin.png'))window.replayDrop=args
        return draw.call(this,img,...args)
      }
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.click('#play')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      const {purchase,indexOf}=await import('./equipment.js')
      Match.prototype.tick=function(dt){
        window.game=this
        if(this.time>1&&window.carrier===undefined){
          const h=this.heroes.find(u=>u.team===0&&u.roam)
          h.gold+=550
          if(!purchase(h,indexOf(1714)))throw Error('No Guardian')
          window.carrier=this.heroes.indexOf(h)
          const m=this.add(1,'minion',{x:50,y:30},1,0,1)
          this.hurt(this.defenses[0],m,1000)
        }
        // Run the actual bots, waves, camps and fights between display samples.
        if(this.time<42)for(let i=0;i<6;i++)tick.call(this,dt)
        else tick.call(this,dt)
      }
    })
    await p.click('.confirm button')
    await p.waitForFunction(()=>window.game?.time>42,null,{timeout:25000})
    const carrier=await p.evaluate(()=>window.carrier)
    await p.evaluate(()=>{
      game.time=125
      game.hurt(game.player,game.heroes.find(u=>u.team&&u.hp),1e6)
      for(const d of game.defenses.filter(d=>d.team&&d.lane===1).reverse())game.hurt(game.player,d,1e6)
      game.hurt(game.player,game.bases[1],1e6)
    })
    await p.waitForSelector('#lobby')
    await p.keyboard.press('6')
    await p.waitForSelector('.trackPlay')
    const slider=p.locator('.trackTools input')
    const play=p.locator('.trackPlay')
    assert.equal(await slider.inputValue(),'0')
    assert.equal(await p.locator('[data-track]').count(),10)
    await p.keyboard.press('Space')
    await p.waitForFunction(()=>document.querySelector('.trackPlay').textContent==='Pause')
    await p.keyboard.press('Space')
    await p.keyboard.press('Home')
    await p.keyboard.press('ArrowRight')
    assert.equal(+await slider.inputValue(),5)
    await p.keyboard.press('End')
    assert.equal(await play.textContent(),'Restart')
    const scores=await p.locator('.trackSide b').allTextContents()
    assert.deepEqual(scores,await p.locator('.results header strong').allTextContents())
    await p.keyboard.press('Space')
    await p.waitForFunction(()=>+document.querySelector('.trackTools input').value>.1)
    await p.keyboard.press('Space')
    assert.equal(await play.textContent(),'Play')
    await p.selectOption('.trackTools select:first-of-type','4')
    await p.selectOption('.trackTools select:last-of-type',{index:1})
    assert.equal(await play.textContent(),'Pause')
    await p.click('[data-panel="0"]')
    await p.reload()
    await p.tap('#history')
    await p.tap('.matchRow')
    await p.tap('[data-panel="5"]')
    await p.waitForSelector('.trackPlay')
    await p.tap('[data-track="'+carrier+'"]')
    await slider.evaluate(el=>{el.value=5;el.dispatchEvent(new Event('input'))})
    await p.waitForFunction(()=>window.replayDrop)
    assert.deepEqual(await p.evaluate(()=>replayDrop),[175,103,10,10])
    await p.evaluate(()=>window.replayDrop=null)
    await p.tap('[data-track="7"]')
    assert.equal(await p.evaluate(()=>window.replayDrop),null)
    assert.equal(await p.getAttribute('[data-track="7"]','aria-pressed'),'true')
    await slider.evaluate(el=>{el.value=40;el.dispatchEvent(new Event('input'))})
    assert.equal(await p.locator('.trackTools span').innerText(),'00:40 / 02:05')
    for(const [width,height] of [[1280,720],[740,320],[320,568],[390,844],[844,390],[1024,768],[568,320],[768,1024],[1366,768],[940,580]]){
      await p.setViewportSize({width,height})
      await p.waitForTimeout(140)
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/map-')+'replay'+width+'.jpg'})
      const overflow=await p.evaluate(()=>[...document.querySelectorAll('.results,.results nav,.report,.trackTools,.mapReplay')].filter(el=>el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2).map(el=>[el.className,el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight]))
      assert.deepEqual(overflow,[],width+' '+JSON.stringify(overflow))
    }
    await p.tap('#backHistory')
    await p.waitForSelector('.historyList')
    await p.evaluate(()=>new Promise((resolve,reject)=>{
      const req=indexedDB.deleteDatabase('hok.map-replays')
      req.onsuccess=()=>resolve()
      req.onerror=()=>reject(req.error)
    }))
    await p.tap('.matchRow')
    await p.tap('[data-panel="5"]')
    await p.getByText('Replay unavailable on this device').waitFor()
    await p.tap('[data-panel="0"]')
    assert.equal(await p.locator('[data-player]').count(),10)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
