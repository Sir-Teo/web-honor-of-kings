const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const watchAreas=require('./watch-cast-areas.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hero,slot,reach,canvas] of [[844,390,'Daji',1,7.5,false],[320,568,'Consort Yu',2,7.5,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true})
      p.setDefaultTimeout(14000)
      const errors=[]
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
            Object.assign(g.player,{x:50,y:50,ranks:[1,1,1]})
            window.near=Object.assign(g.heroes[5],{x:53,y:50,revealed:100})
            window.left=Object.assign(g.heroes[6],{x:44,y:50,revealed:100})
            window.advance=n=>frame(last+n*1000/30)
          }`)
        await route.fulfill({response,body})
      })
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/skill-'+name+'-'+width+'.png'})
      }
      const step=(n=1)=>p.evaluate(n=>advance(n),n)
      const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')))
      const options=()=>p.tap('button[aria-controls=optionsSkills]')
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#settings')
      await p.tap('button[aria-controls=optionsBattle]')
      await p.tap('[name=targetInfo]')
      await options()
      const indicator=p.locator('[name=skillIndicator]'),buffer=p.locator('[name=skillBuffer]')
      assert.equal(await indicator.getAttribute('aria-valuetext'),'Precise')
      await indicator.press('Home')
      assert.equal(await indicator.getAttribute('aria-valuetext'),'Fan-shaped')
      await buffer.press('End')
      assert.equal(await p.textContent('output[for=skillBuffer]'),'8.0')
      await p.selectOption('[name=noTarget]','cancel')
      await indicator.evaluate(el=>el.scrollIntoView({block:'center'}))
      assert.ok(await indicator.evaluate(el=>{
        const panel=el.closest('section')
        return panel.scrollWidth<=panel.clientWidth+1&&
          [...el.nextElementSibling.children].every(l=>l.scrollWidth<=l.clientWidth+1)
      }))
      await capture('options')
      await p.tap('.settings .gold')
      const settings=await saved()
      assert.deepEqual([settings.skillIndicator,settings.skillBuffer,settings.precisionBuffer,settings.noTarget],
        ['fan',8,5,'cancel'])
      await p.reload()
      await p.tap('#play')
      await p.tap('.roster button:has-text("'+hero+'")')
      await p.tap('.confirm button')
      await p.waitForSelector('#score time')
      await step(2)
      const button=p.locator('.spell.s'+slot)
      const finger=async(type,dx=0)=>{
        const {x,y,width:w,height:h}=await button.boundingBox()
        await button.evaluate((el,{type,x,y})=>{
          const capture=el.setPointerCapture
          el.setPointerCapture=()=>{}
          try{
            el.dispatchEvent(new PointerEvent('pointer'+type,{pointerId:92,pointerType:'touch',isPrimary:true,
              bubbles:true,button:0,buttons:type==='up'?0:1,clientX:x,clientY:y}))
          }finally{el.setPointerCapture=capture}
        },{type,x:x+w/2+dx,y:y+h/2})
      }
      // A hero lock overrides the fan even when the thumb points at
      // another hero. Losing the lock cannot silently activate that fan.
      assert.ok(await p.evaluate(()=>game.lockTarget(left)))
      await finger('down')
      await finger('move',60)
      await step()
      assert.ok(await p.evaluate(()=>game.input.castTarget===left))
      await p.evaluate(()=>{left.x=28})
      await step()
      assert.ok(await p.evaluate(()=>!game.input.castTarget&&game.input.castError==='Target lost · Aim again'))
      await finger('up',60)
      assert.ok(await p.evaluate(slot=>!game.player.cd[slot]&&!game.input.order&&!game.input.bufferedSkill,slot))
      await p.evaluate(()=>{left.x=44})
      await step()
      await finger('down')
      await finger('move',-60)
      await step()
      assert.ok(await p.evaluate(()=>game.input.castTarget===left&&game.input.skillIndicator?.fan))
      const previewName=()=>p.locator('#targetInfo:not([hidden]) .info-portrait img').getAttribute('alt')
      assert.equal(await previewName(),await p.evaluate(()=>left.hero.name))
      const [fan]=await p.evaluate(()=>castMarks())
      assert.equal(fan?.name,'aim-sector90.png')
      assert.ok(Math.abs(fan.r-reach)<.01&&Math.abs(Math.abs(fan.angle)-Math.PI)<.01)
      await capture('fan')
      await finger('move',-13)
      await step()
      assert.ok(await p.evaluate(()=>game.input.autoAim&&game.input.castTarget===near&&!castMarks().length))
      assert.equal(await previewName(),await p.evaluate(()=>near.hero.name))
      await finger('move',-40)
      await step()
      // Final sample is back inside the buffer, with no intervening move.
      await finger('up',-13)
      await step()
      assert.ok(await p.evaluate(()=>!game.input.skillIndicator&&
        (game.player.vault?.target??game.dajiShots[0]?.target)===near))
      for(let i=0;i<24;i++)await step(3)
      await p.tap('#pause')
      await p.tap('.pauseMenu nav button:nth-child(3)')
      await options()
      await indicator.press('End')
      await buffer.press('Home')
      assert.equal((await saved()).skillIndicator,'precise')
      assert.equal((await saved()).skillBuffer,3)
      await p.tap('#resume')
      await p.evaluate(slot=>{
        game.player.cd[slot]=0
        Object.assign(game.player,{x:50,y:50})
        Object.assign(left,{x:36,y:50})
        Object.assign(near,{x:53,y:50})
      },slot)
      await step(2)
      await finger('down')
      await finger('move',-13)
      await step()
      assert.ok(await p.evaluate(()=>!game.input.autoAim&&!game.input.skillIndicator.fan))
      await finger('move',-114)
      await step()
      assert.ok(await p.evaluate(()=>game.input.castTarget===left&&!castMarks().length))
      const approach=p.locator('#buffs [data-effect=approach]')
      assert.match(await approach.innerText(),/Move to cast/)
      assert.ok(await approach.locator('b').evaluate(text=>{
        const rect=text.getBoundingClientRect()
        const bar=text.closest('#buffs').getBoundingClientRect()
        return rect.width>35&&rect.left>=bar.left-1&&rect.right<=bar.right+1&&rect.height>8
      }),'the compact HUD must show the approach instruction')
      await capture('precise')
      const mana=await p.evaluate(()=>game.player.mana)
      await finger('up',-114)
      await step()
      assert.ok(await p.evaluate(({mana,slot})=>game.input.order?.target===left&&
        game.input.order.skill===slot&&game.player.cd[slot]===0&&game.player.mana>=mana,{mana,slot}))
      assert.ok(await button.evaluate(el=>el.hasAttribute('data-queued')))
      assert.match(await approach.innerText(),/Approaching/)
      await p.keyboard.press('Escape')
      assert.ok(await p.evaluate(()=>!game.input.order))
      await step()
      assert.ok(!await button.evaluate(el=>el.hasAttribute('data-queued')))
      assert.equal(await approach.count(),0)
      // A final input can be delivered after simulation catch-up and
      // before the next paint. The replacement has never been highlighted.
      await p.evaluate(()=>{
        Object.assign(game.player,{x:50,y:50})
        Object.assign(left,{x:44,y:50})
        Object.assign(near,{x:53,y:50})
      })
      await step()
      await finger('down')
      await finger('move',-28)
      await step()
      assert.ok(await p.evaluate(()=>game.input.castTarget===left))
      await capture('close')
      await p.evaluate(()=>{
        left.revealed=0
        left.hiddenUntil=game.time+3
        Object.assign(near,{x:44,y:50})
      })
      const before=await p.evaluate(()=>game.player.mana)
      await finger('up',-27.8)
      assert.ok(await p.evaluate(({before,slot})=>game.player.cd[slot]===0&&game.player.mana===before&&
        !game.input.order&&!game.input.bufferedSkill,{before,slot}),'A stationary release must not redirect to an unseen replacement')
      // The last point may also be a real change without a move event.
      await p.evaluate(()=>{
        left.revealed=100
        left.hiddenUntil=0
        Object.assign(near,{x:54,y:50})
      })
      await finger('down')
      await finger('move',-28)
      await step()
      assert.ok(await p.evaluate(()=>game.input.castTarget===left))
      await finger('up',28)
      assert.ok(await p.evaluate(()=>(game.player.vault?.target??game.dajiShots[0]?.target)===near),
        'A last-moment swipe may still select another enemy')
      assert.deepEqual(errors,[])
      console.log(hero,width,height,'skill preferences, both indicators, buffer return and pursuit passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
