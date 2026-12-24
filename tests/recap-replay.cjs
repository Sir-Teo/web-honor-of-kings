const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function record(){
  const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
  const {beginRecording,captureFrame}=await import('./map-recording.js')
  const {recordMatch}=await import('./history.js')
  const g=new Match(heroes[0]),u=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50})
  Object.assign(e,{x:52,y:50})
  beginRecording(g)
  let hp
  for(let i=1;i<=300;i++){
    g.tick(1/30)
    if(i===60){
      u.moonUntil=u.invulnerable=g.time+1.5
      g.hurt(e,u,400)
    }
    if(i===125){
      u.shield=250;u.shieldUntil=9
      g.hurt(e,u,450,false,true,false,'Execute')
    }
    if(i===183){
      g.hurt(e,u,700,true,false,false,e.hero.skills[0][0])
      hp=Math.ceil(u.hp)/u.max
    }
    if(i===220)g.hurt(e,u,200)
    if(i===240)g.hurt(g.defenses.find(d=>d.team===1&&d.kind==='tower'),u,1e6)
    captureFrame(g)
  }
  g.winner=1
  recordMatch(g)
  return {hp,name:e.hero.name,skill:e.hero.skills[0][0]}
}

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[568,320],[844,390]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'})
      p.setDefaultTimeout(15000)
      const press=s=>touch?p.tap(s):p.click(s)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/seek-'+name+width+'.jpg'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const hit=await p.evaluate(record)
      const open=async()=>{
        await press('#history')
        await press('.matchRow')
        await press('[data-panel="3"]')
        await press('.combat-log li > details > summary')
        await press('.recapProtection summary')
      }
      await open()
      await press('.sources details.credited summary')
      await press('.hitControls [data-kind=magic]')
      const chosen='.recapHit:visible [data-review]'
      await p.locator(chosen).scrollIntoViewIfNeeded()
      await capture('combat')
      const position=await p.locator('.report').evaluate(r=>r.scrollTop)
      if(touch)await press(chosen)
      else await p.press(chosen,'Enter')
      const slider=p.locator('.trackTools input')
      const watch='.reviewTools .watchHit'
      const paused=async at=>{
        await p.waitForFunction(at=>document.querySelector('.trackPlay')?.textContent==='Play'&&
          Math.abs(+document.querySelector('.trackTools input').value-at)<.00001,at)
      }
      await paused(6.1)
      assert.equal(await p.locator('[data-track="0"]').getAttribute('aria-pressed'),'true')
      const ratio=await p.locator('[data-track="0"] i').evaluate(i=>+i.style.transform.slice(7,-1))
      assert.ok(Math.abs(ratio-hit.hp)<.000001,ratio+' expected '+hit.hp)
      assert.ok((await p.innerText('.reviewTools')).includes(hit.skill))
      assert.ok((await p.innerText('.reviewTools')).includes(hit.name))
      assert.match(await p.innerText('.reviewTools strong'),/00:06.10 · −700 HP/)
      assert.equal(await p.isVisible('#backHistory'),false)
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.reviewTools, .report, .results, .trackTools')].every(e=>
        e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1)))
      const healthLabel=await p.getAttribute('[data-track="0"]','aria-label')
      assert.ok(healthLabel.endsWith(Math.ceil(hit.hp*100)+'%'))
      await capture('map')
      const step=async dir=>{
        if(touch)await press('[data-step="'+dir+'"]')
        else await p.keyboard.press(dir<0?',':'.')
      }
      await step(-1)
      await paused(182/30)
      assert.match(await p.innerText('.trackTools span'),/^00:06.06 /)
      assert.ok(await p.locator('[data-track="0"] i').evaluate(i=>+i.style.transform.slice(7,-1))>ratio)
      await step(1)
      await paused(6.1)
      await p.selectOption('.trackTools select:first-of-type','4')
      await press(watch)
      await p.waitForFunction(()=>document.querySelector('.trackPlay').textContent==='Pause')
      assert.ok(+await slider.inputValue()>=2.1-1e-6&&+await slider.inputValue()<6.1)
      await paused(6.1)
      if(width===1280||width===320){
        await press('.trackView')
        await p.waitForSelector('.trackField:not([hidden]) canvas[data-layer=world]')
        assert.equal(await p.getAttribute('[data-track="0"]','aria-label'),healthLabel)
        await capture('field')
        await step(1)
        await paused(184/30)
        await step(-1)
        await paused(6.1)
        await press(watch)
        await p.waitForFunction(()=>document.querySelector('.trackPlay').textContent==='Pause')
        await paused(6.1)
      }
      if(touch)await press('.toRecap')
      else await p.keyboard.press('4')
      await p.waitForSelector('.defeats .recap')
      assert.equal(await p.locator('.recapHit:visible').count(),1)
      assert.equal(await p.locator('.credited[open],.recapProtection[open]').count(),2)
      assert.equal(await p.locator('[data-review]:focus').count(),1)
      assert.ok(Math.abs(await p.locator('.report').evaluate(r=>r.scrollTop)-position)<2)
      assert.equal(await p.isVisible('#backHistory'),true)
      await press('.protectionHit:last-child [data-review]')
      await paused(2)
      assert.match(await p.innerText('.reviewTools strong'),/Blocked/)
      await press(watch)
      await p.waitForFunction(()=>document.querySelector('.trackPlay').textContent==='Pause')
      await paused(2)
      await press('.toRecap')
      await press('.hitControls [data-kind=all]')
      await press('.recapHit [data-review]:text("Final hit")')
      await paused(8)
      assert.match(await p.getAttribute('[data-track="0"]','aria-label'),/Defeated/)
      await press('[data-panel="0"]')
      assert.equal(await p.locator('.reviewTools').count(),0)
      await press('[data-panel="5"]')
      await paused(0)
      await p.evaluate(()=>{
        const key='hok.history.v1',entries=JSON.parse(localStorage.getItem(key))
        entries[0].replayKey='unavailable'
        localStorage.setItem(key,JSON.stringify(entries))
      })
      await p.reload()
      await open()
      await press('.protectionHit:last-child [data-review]')
      await p.waitForSelector('.mapReplay:text("Replay unavailable")')
      assert.ok(await p.isDisabled(watch))
      await press('.toRecap')
      assert.equal(await p.locator('.recapProtection[open]').count(),1)
      assert.deepEqual(errors,[])
      console.log(width,height,'hit review, playback, return and missing recording passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
