const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[844,390,true],[390,844,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(10000)
      const press=s=>touch?p.tap(s):p.click(s)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/guide-'+name+width+'.jpg'})
      }
      const keys=async(...names)=>{for(const name of names)await p.keyboard.press(name)}
      const open=async()=>{
        if(touch){await press('#score');await press('[data-panel="2"]')}
        else await keys('Tab','3')
        await p.waitForSelector('[data-boss-guide="0"]')
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#heroes')
      await press('#practice')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          window.advance=n=>{for(let i=0;i<n;i++)tick.call(game,1/30)}
          advance(5)
        }
      })
      await press('.practicePicker .gold')
      await p.waitForFunction(()=>window.game?.time>0)
      if(!touch)await keys('Backquote')
      await open()
      await capture('cards')
      const first='[data-boss-guide="0"]',second='[data-boss-guide="1"]'
      if(touch)await press(first)
      else await keys('ArrowDown','Enter')
      await p.waitForSelector('#pit-guide-0')
      assert.match(await p.innerText('#pit-guide-0 .sweep small'),/Windup 0\.67s · Cooldown 12s/)
      assert.match(await p.innerText('#pit-guide-0 .slam small'),/Windup 1s · Cooldown 10s/)
      if(touch)await press(second)
      else await keys('ArrowRight','Enter')
      await p.waitForSelector('#pit-guide-1')
      assert.equal(await p.getAttribute(first,'aria-expanded'),'false')
      assert.match(await p.innerText('#pit-guide-1'),/five times/)
      assert.match(await p.innerText('#pit-guide-1 .pulse small'),/Windup 1\.1s · Cooldown 10s · Cast range 4\.5/)
      assert.match(await p.innerText('#pit-guide-1 .slam small'),/Windup 1\.5s · Cooldown 12s/)
      assert.match(await p.innerText('#pit-guide-1 .counter small'),/Windup 1\.4s · Cooldown 6s/)
      assert.equal(await p.locator('[data-guide]:visible').count(),1)
      const overflow=await p.locator('.report').evaluate(el=>el.scrollWidth-el.clientWidth)
      assert.ok(overflow<=1,'Report overflows by '+overflow)
      await capture('roar')
      if(touch)await press('#pit-guide-1 [data-drill=pulse]')
      else await keys('ArrowDown','Enter')
      await p.waitForSelector('.results',{state:'hidden'})
      assert.deepEqual(await p.evaluate(()=>{
        const b=game.bosses[1]
        return [game.player.x-b.x,game.player.y-b.y,!game.input.freeCamera]
      }),[5.5,0,true])
      await p.evaluate(()=>advance(32))
      assert.equal(await p.evaluate(()=>game.bosses[1].impact.kind),'pulse')
      await open()
      if(touch)await press(second)
      else await keys('ArrowDown','ArrowRight','Enter')
      await p.waitForSelector('#pit-guide-1 .casting')
      assert.match(await p.innerText('#pit-guide-1 .casting'),/Next hit in/)
      const cooldown=p.locator('#pit-guide-1 .pulse .pit-recovery')
      assert.equal(await cooldown.innerText(),'CD 10.0s')
      assert.equal(await p.locator('#pit-guide-1 .pit-recovery').count(),1)
      assert.ok(await cooldown.evaluate(el=>el.parentElement.scrollWidth<=el.parentElement.clientWidth+1))
      await capture('next')
      await press('#resume')
      let release
      if(!touch){
        await p.keyboard.down('d')
        release=()=>p.keyboard.up('d')
      }else if(browser.browserType().name()==='chromium'){
        const cdp=await p.context().newCDPSession(p)
        const box=await p.locator('#stick').boundingBox()
        const x=box.x+box.width/2,y=box.y+box.height/2
        const finger=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        await finger('touchStart',[{x,y}])
        await finger('touchMove',[{x:x+40,y}])
        release=()=>finger('touchEnd',[])
      }
      if(release){
        await p.waitForFunction(()=>game.input.move.x>.7)
        await p.evaluate(()=>advance(25))
        await release()
        // Desktop samples held keys once per rendered frame. Let the
        // release reach the simulation before advancing another 100 ticks.
        await p.waitForFunction(()=>!game.input.move.x&&!game.input.move.y)
        await p.evaluate(()=>advance(100))
        assert.ok(await p.evaluate(()=>game.player.hp===game.player.max&&game.bosses[1].impact.hit))
      }else await p.evaluate(()=>advance(125))
      await open()
      if(touch){await press(first);await press('#pit-guide-0 [data-drill=slam]')}
      else await keys('ArrowDown','Enter','ArrowDown','ArrowRight','Enter')
      await p.waitForSelector('.results',{state:'hidden'})
      await p.evaluate(()=>advance(65))
      assert.ok(await p.evaluate(()=>game.bosses[0].impact.kind==='slam'&&game.player.launchedUntil>game.time))
      await p.evaluate(()=>advance(55))
      await open()
      if(touch){await press(second);await press('#pit-guide-1 [data-drill=counter]')}
      else await keys('ArrowDown','ArrowRight','Enter','ArrowDown','ArrowRight','ArrowRight','Enter')
      await p.waitForSelector('.results',{state:'hidden'})
      await p.evaluate(()=>advance(48))
      assert.equal(await p.evaluate(()=>game.bosses[1].retaliation.kind),'counter')
      await capture('thunder')
      await open()
      await press(second)
      assert.match(await p.innerText('#pit-guide-1 .counter.casting'),/Next hit in/)
      await press('#resume')
      await p.evaluate(()=>advance(25))
      assert.match(await p.evaluate(()=>game.practice.lastPit.label),/Thunder · 0\/1 dodged/)
      assert.deepEqual(errors,[])
      console.log(width,height,'guide, cast timing and solo drills OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
