const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[844,390,true],[390,844,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(14000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {trackCall}=await import('./signals.js')
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.time=90
          this.spawnWave()
          const a=this.heroes[1]
          Object.assign(a,{x:51,y:50})
          Object.assign(this.player,{x:30,y:50})
          for(const m of this.units)if(m.kind==='minion'&&m.team===1&&m.lane===0)
            Object.assign(m,{x:50,y:50})
          window.respond=()=>g.bot(a,1/30)
          window.expire=()=>{g.time+=8;trackCall(g)}
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.g)
      const prompt=p.locator('#farmAlert')
      assert.equal(await prompt.count(),0)
      const {x,y,width:w,height:h}=await p.locator('#mini').boundingBox()
      const mx=x+w/2,my=y+h/2
      const cdp=touch&&process.env.WEBKIT!=='1'?await p.context().newCDPSession(p):null
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:mx,y:my,id:1}]})
      else{
        await p.mouse.move(mx,my)
        await p.mouse.down()
      }
      await prompt.waitFor({state:'visible'})
      assert.match(await prompt.textContent(),/Wait for me.*Clash Lane wave/)
      const check=()=>prompt.evaluate(el=>{
        const a=el.getBoundingClientRect()
        return [...document.querySelectorAll('#mini,#allies,#expandMap,#quick,#score,#pause,#shop,#status,#buffs')].filter(e=>{
          const b=e.getBoundingClientRect()
          return b.width&&b.height&&a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y
        }).map(e=>e.id)
      })
      assert.deepEqual(await check(),[])
      await prompt.locator('img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/wave-alert-'+width+'.jpg'})
      if(cdp){
        const dispatch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        if(width===844){
          const r=await prompt.boundingBox()
          const scout={x:mx,y:my,id:1},order={x:r.x+r.width/2,y:r.y+r.height/2,id:2}
          await dispatch('touchStart',[scout,order])
          await dispatch('touchMove',[scout,{...order,y:order.y+64}])
          await dispatch('touchMove',[scout,order])
          await dispatch('touchEnd',[order])
          assert.ok(await p.evaluate(()=>g.input.camera&&!g.call?.holdWave))
          // A defense warning can take over the same slot while the
          // second finger is still down. Neither offer owns that lift.
          await dispatch('touchStart',[scout,order])
          await p.evaluate(()=>{g.bases[0].underAttackUntil=g.time+2})
          await p.waitForSelector('#defendAlert')
          await dispatch('touchEnd',[order])
          assert.ok(await p.evaluate(()=>g.input.camera&&!g.call))
          await p.evaluate(()=>{g.bases[0].underAttackUntil=0})
          await prompt.waitFor()
          await dispatch('touchStart',[scout,order])
          await dispatch('touchEnd',[order])
          await p.waitForFunction(()=>g.call?.holdWave)
          assert.ok(await p.evaluate(()=>!!g.input.camera))
        }
        await dispatch('touchEnd',[])
      }else await p.mouse.up()
      await p.waitForFunction(()=>!g.input.camera)
      if(!cdp||width!==844){
        if(touch)await press('#farmAlert')
        else await p.keyboard.press('Shift+i')
      }
      await p.waitForFunction(()=>g.call?.holdWave)
      await prompt.waitFor({state:'detached'})
      assert.deepEqual(await p.evaluate(()=>[g.teamMessages.length,g.call.label]),[1,'Wait for me · Clash Lane'])
      await p.evaluate(()=>respond())
      await p.waitForSelector('#allies [data-signal=coming]')
      assert.match(await p.locator('#allies [data-signal=coming]').first().getAttribute('aria-label'),/Waiting for you to farm/)
      await p.evaluate(()=>expire())
      await p.waitForSelector('#allies [data-signal=coming]',{state:'detached'})
      if(touch)await press('#shareSkill')
      else await p.keyboard.press('Enter')
      const row=p.locator('[data-order=holdWave]')
      await row.scrollIntoViewIfNeeded()
      if(process.env.CAPTURE)await p.screenshot({path:'.work/wave-chat-'+width+'.jpg'})
      if(touch)await row.tap()
      else await p.keyboard.press(await row.getAttribute('aria-keyshortcuts'))
      await p.waitForFunction(()=>g.call.at===98&&g.call.holdWave)
      assert.equal(await p.evaluate(()=>g.teamMessages.length),2)
      assert.deepEqual(errors,[])
      console.log(width,height,'camera prompt, quick chat and wave order passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
