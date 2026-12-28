const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    for(const [width,height,touch] of [[320,568,true],[740,320,true],[1280,720,false]]){
      const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(18000)
      const press=s=>touch?p.tap(s):p.click(s)
      const recall=()=>touch?press('#recall'):p.keyboard.press('f')
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          const g=window.game=this
          g.time=90;g.wave=Infinity;g.bot=g.defend=()=>{}
          Object.assign(g.player,{x:50,y:50,shield:1500,shieldUntil:120})
          const tower=g.defenses.find(d=>d.kind==='tower'&&d.team!==g.player.team)
          Object.assign(tower,{x:56,y:50,atk:300})
          window.fire=()=>g.attack(tower,g.player)
          window.step=n=>{while(n-->0)tick.call(g,1/30)}
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>!!window.game)
      const wait=label=>p.waitForFunction(text=>document.querySelector('#status>span').textContent===text,label)
      const check=async state=>{
        const el=p.locator('#status>span[data-recall='+state+']')
        const box=await el.boundingBox()
        assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height,JSON.stringify(box))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/recall-'+state+'-'+width+'.png'})
      }
      // The warning must be visible before a one-second hold can finish.
      await p.evaluate(()=>{game.player.hp-=500;fire()})
      const risks='#recall[data-interrupt],#recovery[data-interrupt]'
      await p.waitForFunction(s=>document.querySelectorAll(s).length===2,risks)
      for(const id of ['recall','recovery']){
        const el=p.locator('#'+id)
        assert.match(await el.getAttribute('aria-description'),/Incoming hit/)
        assert.equal(await el.evaluate(b=>getComputedStyle(b,'::before').content),'"!"')
      }
      if(process.env.CAPTURE)await p.screenshot({path:'.work/utility-risk-'+width+'.png'})
      // Hold or hover to see the part of Recovery that beats the bolt.
      const send=touch&&await sendTouch(p)
      const button=p.locator('#recovery')
      const bounds=await button.boundingBox()
      if(touch)await send('touchStart',{x:bounds.x+bounds.width/2,y:bounds.y+bounds.height/2,id:1})
      else await button.hover()
      await p.waitForSelector('#recovery[aria-describedby=skillTip]')
      const tip=p.locator('#skillTip')
      const gain=await p.evaluate(()=>Math.round(game.player.max*.03))
      assert.match(await tip.textContent(),/At risk · Hit in 0.7s/)
      assert.ok((await tip.textContent()).includes(gain+' HP expected before impact.'))
      const box=await tip.boundingBox()
      assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/recovery-risk-'+width+'.png'})
      await p.evaluate(()=>game.settings.shotWarnings=false)
      await p.waitForFunction(()=>document.querySelector('#skillTip').textContent.includes('Est. '))
      assert.doesNotMatch(await tip.textContent(),/before impact|Hit in/)
      if(touch)await send('touchEnd')
      else await p.mouse.move(0,0)
      await p.waitForSelector('#skillTip',{state:'hidden'})
      assert.equal(await p.evaluate(()=>game.player.recoveryReady),0)
      await p.waitForSelector(risks,{state:'detached'})
      await p.evaluate(()=>{
        game.settings.shotWarnings=true
        game.player.hp=game.player.max
      })
      await p.waitForSelector('#recall[data-interrupt]')
      assert.equal(await p.getAttribute('#recovery','data-interrupt'),null)
      // Discard the preview bolt and reset the tower's escalating damage.
      await p.evaluate(()=>game.shots.pop().u.chain=0)
      await p.waitForSelector(risks,{state:'detached'})
      assert.equal(await p.getAttribute('#recall','aria-description'),null)
      await recall()
      await p.evaluate(()=>step(105))
      await wait('Recalling · 3.5s')
      await check('active')
      assert.equal(await p.locator('#status>span').evaluate(el=>el.style.getPropertyValue('--elapsed')),'50%')
      await p.evaluate(()=>fire())
      await wait('Recalling · 3.5s · Hit in 0.7s')
      await check('danger')
      await p.evaluate(()=>game.settings.shotWarnings=false)
      await wait('Recalling · 3.5s')
      await p.evaluate(()=>{game.settings.shotWarnings=true;step(20)})
      await wait('Recalling · 2.9s · Hit in 0.1s')
      // Press Cancel before impact. Lifting after the hit must not turn
      // that same press into a new seven-second channel.
      const {x,y,width:w,height:h}=await p.locator('#recall').boundingBox()
      const point={x:x+w/2,y:y+h/2,id:1}
      if(touch)await send('touchStart',point)
      else{await p.mouse.move(point.x,point.y);await p.mouse.down()}
      await p.evaluate(()=>step(1))
      await wait('Recall interrupted · Hit')
      if(touch)await send('touchEnd')
      else await p.mouse.up()
      assert.equal(await p.evaluate(()=>game.player.recall),0,'stale Cancel restarted Recall')
      await check('broken')
      assert.ok(await p.evaluate(()=>!game.player.recall&&game.player.shield===1200&&game.player.hp===game.player.max))
      assert.equal(await p.getAttribute('#recall','aria-label'),'Recall')
      await recall()
      await wait('Recalling · 7.0s')
      await recall()
      await p.waitForSelector('#status>span[data-recall]',{state:'detached'})
      await recall()
      await p.evaluate(()=>step(209))
      await wait('Recalling · 0.1s')
      if(touch)await send('touchStart',point)
      else await p.mouse.down()
      await p.evaluate(()=>step(1))
      await p.waitForSelector('#status>span[data-recall]',{state:'detached'})
      if(touch)await send('touchEnd')
      else await p.mouse.up()
      assert.equal(await p.evaluate(()=>game.player.recall),0,'late Cancel started Recall at base')
      assert.ok(await p.evaluate(()=>game.player.returnedAt===game.time))
      assert.deepEqual(errors,[])
      console.log(width,height,'timer, forecast, settings, shielded hit, retry, cancel and arrival passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
