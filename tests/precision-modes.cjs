const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const watchAreas=require('./watch-cast-areas.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,canvas] of [[844,390,false],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true})
      p.setDefaultTimeout(13000)
      const errors=[]
      let fans=0,sheets=0
      p.on('request',r=>{
        if(r.url().endsWith('/aim-sector90.png'))fans++
        if(r.url().endsWith('/aim-precision.webp'))sheets++
      })
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await watchAreas(p)
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            Object.assign(g.player,{x:50,y:50})
            window.foe=Object.assign(g.heroes[5],{x:54,y:50})
            window.creep=Object.assign(g.add(1,'minion',{x:43,y:50},4000,10,2),{skin:'wizard1',stun:100})
            const tick=g.tick.bind(g)
            let steps=[]
            g.tick=dt=>{
              steps.push(g.input.attackMode)
              tick(dt)
            }
            window.advance=n=>{
              steps=[]
              frame(last+n*1000/30)
              return steps
            }
          }`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const shape=p.locator('[name=preciseAttack]'),cast=p.locator('[name=precisionCast]')
      const buffer=p.locator('[name=precisionBuffer]')
      const label=slider=>slider.getAttribute('aria-valuetext')
      const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')))
      const select=async(slider,key)=>{
        await slider.evaluate(el=>el.scrollIntoView({block:'center'}))
        await slider.press(key)
        assert.ok(await slider.evaluate(el=>{
          const section=el.closest('section')
          return section.scrollWidth<=section.clientWidth+1&&
            [...el.nextElementSibling.children].every(l=>l.scrollWidth<=l.clientWidth+1)
        }),'mode labels should fit at '+width)
      }
      await p.tap('#settings')
      await p.tap('[aria-controls=optionsAttack]')
      assert.equal(await label(shape),'Off')
      assert.ok(await cast.isHidden())
      await select(shape,'End')
      assert.equal(await label(shape),'Fan-shaped')
      await select(cast,'Home')
      assert.equal(await label(cast),'Lift to Cast')
      await buffer.press('ArrowRight')
      assert.equal(await p.textContent('.bufferRow output'),'5.1')
      await buffer.evaluate(e=>e.scrollIntoView({block:'center'}))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/precision-settings-'+width+'.png'})
      if(canvas)await select(shape,'ArrowLeft')
      await p.tap('.settings .gold')
      assert.equal((await saved()).precisionBuffer,5.1)
      await p.reload()
      await p.tap('#play')
      await p.tap('.roster button:has-text("Hou Yi")')
      await p.tap('.confirm button')
      await p.waitForSelector('#score time')
      const step=n=>p.evaluate(n=>advance(n),n)
      await step(2)
      const pause=async()=>{
        await p.tap('#pause')
        await p.tap('.pauseMenu nav button:nth-child(3)')
        await p.tap('[aria-controls=optionsAttack]')
      }
      assert.equal(sheets,canvas?1:0,'only load the chosen indicator at battle start')
      if(canvas){
        assert.equal(fans,0,'unused fan art should not be on the loading path')
        await pause()
        assert.equal(await label(shape),'Precise')
        const loaded=p.waitForResponse('**/aim-sector90.png')
        await select(shape,'End')
        await loaded
        await buffer.press('End')
        assert.equal((await saved()).precisionBuffer,8)
        await p.tap('#resume')
      }
      assert.equal(fans,1)
      // Dispatch each finger independently, including a final lift at
      // a point that did not receive a move event.
      const touch=(selector,pointerId)=>(type,dx=0)=>p.locator(selector).evaluate((b,{type,pointerId,dx})=>{
        const box=b.getBoundingClientRect(),capture=b.setPointerCapture
        b.setPointerCapture=()=>{}
        try{
          b.dispatchEvent(new PointerEvent('pointer'+type,{pointerId,pointerType:'touch',isPrimary:pointerId===92,
            bubbles:true,button:0,buttons:type==='down'||type==='move'?1:0,
            clientX:box.x+box.width*(.5+dx),clientY:box.y+box.height/2}))
        }finally{b.setPointerCapture=capture}
      },{type,pointerId,dx})
      const finger=touch('#attack',92),skill=touch('.spell.s1',93)
      async function skillFirst(cast){
        await skill('down')
        await skill('move',-.65)
        const wheel=()=>p.locator('#skillWheel img').evaluate(el=>el.style.transform)
        const cursor=await wheel()
        const lock=await p.evaluate(()=>game.lockedTarget()?.id)
        await finger('down')
        await finger('move',.15)
        const expected=cast==='tap'?Array(6).fill('basic'):Array(6).fill(null)
        if(cast==='adaptive')expected.fill('basic',4)
        assert.deepEqual(await step(6),expected,cast+' during skill aim')
        assert.ok(await p.evaluate(()=>game.input.aiming&&!game.input.precision&&game.input.preview))
        await finger('up')
        assert.deepEqual(await step(2),[cast==='lift'?'basic':null,null])
        assert.ok(await p.isVisible('#skillWheel'))
        assert.equal(await wheel(),cursor)
        assert.equal(await p.evaluate(()=>game.lockedTarget()?.id),lock)
        await skill('cancel')
        assert.deepEqual(await step(1),[null])
      }
      await finger('down')
      assert.deepEqual(await step(8),Array(8).fill(null))
      await finger('move',-.2)
      await step(1)
      assert.ok(await p.evaluate(()=>game.input.precision?.target===creep&&!game.player.attackAt))
      const [mark]=await p.evaluate(()=>castMarks())
      assert.equal(mark?.name,'aim-sector90.png')
      assert.ok(Math.abs(mark.r-16)<.01&&Math.abs(Math.abs(mark.angle)-Math.PI)<.01)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/precision-fan-'+width+'.png'})
      await finger('up',-.2)
      assert.deepEqual(await step(2),['basic',null])
      assert.ok(await p.evaluate(()=>game.lockedTarget()===creep&&game.player.lastStrike?.target===creep&&!castMarks().length))
      await skillFirst('lift')
      await pause()
      assert.equal(await label(shape),'Fan-shaped')
      assert.equal(await label(cast),'Lift to Cast')
      await select(cast,'ArrowRight')
      assert.equal((await saved()).precisionCast,'tap')
      const loaded=canvas?null:p.waitForResponse('**/aim-precision.webp')
      await select(shape,'ArrowLeft')
      await loaded
      assert.equal((await saved()).preciseAttack,'precise')
      await p.tap('#resume')
      await p.evaluate(()=>game.lockTarget(null))
      for(let i=0;i<6;i++)await step(8)
      await finger('down')
      await finger('up',-.3)
      // A finished flick retains its next target across a new skill aim.
      await skill('down')
      await skill('move',-.65)
      assert.deepEqual(await step(2),['basic',null])
      assert.ok(await p.evaluate(()=>game.player.lastStrike?.target===foe&&game.lockedTarget()===creep))
      await skill('cancel')
      await skillFirst('tap')
      await pause()
      await select(cast,'End')
      await select(shape,'End')
      await select(shape,'ArrowLeft')
      await p.tap('#resume')
      await finger('down')
      assert.deepEqual(await step(8),[null,null,null,null,'basic','basic','basic','basic'])
      await finger('up')
      assert.deepEqual(await step(2),[null,null])
      await skillFirst('adaptive')
      // An Adaptive hold keeps its original delay. Moving the attack
      // thumb cannot redirect the skill thumb or take back the wheel.
      for(const tap of [true,false]){
        await finger('down')
        await step(1)
        await skill('down')
        await skill('move',-.65)
        const cursor=()=>p.locator('#skillWheel img').evaluate(el=>el.style.transform)
        const aim=await cursor()
        await finger('move',.45)
        if(tap)await finger('up',.45)
        assert.deepEqual(await step(5),tap?['basic',null,null,null,null]:[null,null,null,'basic','basic'])
        assert.ok(await p.evaluate(()=>game.input.aiming&&!game.input.precision&&!document.querySelector('#skillWheel').hidden))
        assert.equal(await cursor(),aim)
        if(!tap)await finger('up',.45)
        await skill('cancel')
        assert.deepEqual(await step(1),[null])
      }
      // A skill can take the wheel between draws. The first finger
      // continues repeating until its own release, with no new press.
      await finger('down')
      await step(5)
      await skill('down')
      await p.evaluate(()=>window.at=2.5)
      await finger('up')
      const held=await step(4)
      await skill('cancel')
      await p.evaluate(()=>window.at=0)
      await finger('down')
      await finger('move',-.3)
      assert.ok(await p.isVisible('#skillWheel'))
      await finger('cancel')
      const canceled=await p.evaluate(()=>!game.input.precision&&document.querySelector('#skillWheel').hidden)
      assert.deepEqual({held,canceled},{held:['basic','basic',null,null],canceled:true})
      assert.deepEqual({fans,sheets},{fans:1,sheets:1},'switching modes should reuse each download')
      assert.deepEqual(errors,[])
      console.log(width,canvas?'Canvas':'native renderer','fan, lift, sub-tick tap, adaptive hold and settings passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
