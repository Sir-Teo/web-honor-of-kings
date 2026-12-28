const {observeBars}=require('./bar-anchors.cjs')
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [width,height,count] of webgl?[[740,320,2]]:[[320,568,5],[740,320,2],[390,844,3]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
      page.setDefaultTimeout(webgl?45000:10000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await observeBars(page)
      if(webgl){
        // Give software WebGL time to finish each draw. Otherwise queued
        // frames alone can delay input past the 350 ms stale tap guard.
        await page.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({quality:'eco',shadows:false})))
        await page.route('**/battle.js',async route=>{
          const response=await route.fetch()
          const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',
            'setTimeout(()=>raf=requestAnimationFrame(frame),480)')
          await route.fulfill({response,body})
        })
      }
      await page.addInitScript(()=>{
        let seed=83
        Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.tap('#play')
      await page.tap('.roster button:has-text("Hou Yi")')
      await page.evaluate(async count=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          g.bot=g.defend=()=>{}
          g.wave=Infinity
          g.time=100
          Object.assign(g.settings,{tapHealthBars:true,portraits:false,autoAttack:false,stickMode:'fixed'})
          Object.assign(g.player,{x:50,y:50})
          window.enemies=g.heroes.slice(5,5+count)
          window.position=(x,y)=>enemies.forEach((e,i)=>Object.assign(e,{x,y,revealed:200,hp:e.max*(1-i*.15)}))
          position(54,50)
          window.step=()=>{
            let target
            for(let i=0;i<20;i++){
              tick.call(g,1/30)
              target??=g.player.lastStrike?.target
            }
            return target
          }
        }
      },count)
      await page.tap('.confirm button')
      await page.waitForFunction(()=>window.g&&window.bars&&enemies.every(u=>bars.has(u)))
      if(webgl){
        await page.waitForSelector('.loading',{state:'detached'})
        assert.ok(await page.evaluate(()=>!!document.querySelector('#world').getContext('webgl2')))
        // Wait for the projected bars to settle after the entry camera.
        await page.waitForFunction(()=>{
          const bar=bars.get(enemies[0])
          if(!bar||window.prevBar===bar)return false
          window.prevBar=bar
          return (window.paints=(window.paints||0)+1)>=5
        })
      }
      const session=await page.context().newCDPSession(page)
      const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
      const picker=page.locator('#barPicker'),choices=picker.locator('span')
      const action=async text=>{
        await picker.locator('em').filter({hasText:text}).waitFor()
        assert.equal(await picker.locator('em').innerText(),text)
        assert.ok(await picker.locator('header').evaluate(el=>[...el.children].every(line=>line.scrollWidth<=line.clientWidth)))
      }
      const names=()=>choices.locator('img').evaluateAll(imgs=>imgs.map(img=>img.alt))
      const point=()=>page.evaluate(()=>{
        const {x,y}=bars.get(enemies[0])
        return {x,y,id:1}
      })
      const state=()=>page.evaluate(()=>[g.lockedHero()?.hero.name||'',g.input.bufferedAttack?.target.hero.name||''])
      const open=async()=>{
        const finger=await point()
        await send('touchStart',finger)
        await picker.waitFor()
        assert.equal(await choices.count(),count)
        const box=await picker.boundingBox()
        assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height)
        if(height===320&&finger.y>=104||finger.y>=box.height+16)
          assert.ok(box.y+box.height<=finger.y-12||box.y>=finger.y+31,'picker should clear the fight')
        assert.ok(await page.evaluate(()=>!g.input.move.x&&!g.input.move.y&&!g.input.camera))
      }
      const aim=async i=>{
        const slot=choices.nth(i)
        const {x,y,width,height}=await slot.boundingBox()
        await send('touchMove',{x:x+width/2,y:y+height/2,id:1})
        await picker.locator('span.chosen').waitFor()
        return slot.locator('img').getAttribute('alt')
      }
      const aimEdge=async delta=>{
        const box=await choices.first().boundingBox(),edge=box.x+box.width
        await send('touchMove',{x:edge-.2,y:box.y+box.height/2,id:1})
        await picker.locator('span:first-child.chosen').waitFor()
        // Simulate rounding on lift or a final slide with no intervening move.
        await page.evaluate(x=>window.addEventListener('pointerup',e=>{
          Object.defineProperty(e,'clientX',{value:x})
        },{once:true,capture:true}),edge+delta)
        return names()
      }
      const end=async(type='touchEnd')=>{
        await send(type)
        await picker.waitFor({state:'hidden'})
        assert.ok(await page.evaluate(()=>!g.input.camera&&!g.input.move.x&&!g.input.move.y))
      }
      const steerAfterOpen=async(releaseStickFirst=false)=>{
        await open()
        const rect=await page.locator('#stick').boundingBox()
        const stick={x:rect.x+rect.width/2,y:rect.y+rect.height/2,id:3}
        const up={...stick,y:stick.y-30}
        const target=await aim(1)
        const box=await choices.nth(1).boundingBox()
        const pick={x:box.x+box.width/2,y:box.y+box.height/2,id:1}
        await send('touchStart',pick,stick)
        assert.ok(await picker.isVisible(),'grabbing the stick closed the picker')
        await send('touchMove',pick,up)
        await page.waitForFunction(()=>g.input.move.y<-.9)
        assert.equal(await choices.nth(1).getAttribute('class'),'chosen')
        if(process.env.CAPTURE)await page.screenshot({path:'.work/steer-pick-'+width+(releaseStickFirst?'-floating':'')+'.png'})
        if(releaseStickFirst){
          await send('touchEnd',up)
          assert.ok(await picker.isVisible())
          assert.deepEqual(await state(),['',''])
        }else{
          await send('touchEnd',pick)
          assert.ok(await picker.isHidden())
          assert.ok(await page.evaluate(()=>g.input.move.y<-.9))
          assert.deepEqual(await state(),[target,target])
        }
        await end()
        assert.deepEqual(await state(),[target,target])
        // The previous choice was painted above its neighbors. Wait for
        // the unlocked order before sampling the next front bar.
        await page.evaluate(()=>{g.lockTarget(null);bars.clear()})
        await page.waitForFunction(()=>enemies.every(u=>bars.has(u)))
      }
      const loseFront=async()=>{
        await open()
        const [front,...others]=await names()
        await end()
        // A quick release after losing the front hero cannot attack
        // either survivor, even when enough choices remain for a hold.
        await page.evaluate(name=>window.addEventListener('pointerup',()=>{
          enemies.find(u=>u.hero.name===name).life++
          bars.clear()
        },{capture:true,once:true}),front)
        const {x,y}=await point()
        await page.touchscreen.tap(x,y)
        assert.deepEqual(await state(),['',''])
        await page.waitForFunction(()=>enemies.every(u=>bars.has(u)))
        await send('touchStart',await point())
        await page.evaluate(name=>{enemies.find(u=>u.hero.name===name).life++},front)
        // Only a hold may choose among the survivors. The revived hero
        // occupies the same pixels but its previous life cannot be picked.
        await picker.waitFor({timeout:3000})
        assert.deepEqual(await names(),others)
        await aim(0)
        await end()
        assert.deepEqual(await state(),[others[0],others[0]])
        await page.evaluate(()=>g.lockTarget(null))
      }
      if(process.env.CROWD){
        const unit=await page.evaluate(()=>{
          const u=enemies[1]
          g.lockTarget(u)
          const proto=CanvasRenderingContext2D.prototype
          const {fillText,clearRect}=proto
          window.plates=[]
          proto.clearRect=function(...args){
            if(this.canvas.id==='overlay')window.plates=[]
            return clearRect.apply(this,args)
          }
          proto.fillText=function(text,x,y,...args){
            if(this.canvas.id==='overlay'&&(text==='Stunned'||/^\d+ \/ \d+$/.test(text))){
              const m=this.getTransform(),scale=this.canvas.width/innerWidth
              plates.push({text,x:(m.e+x*m.a)/scale,y:(m.f+y*m.d)/scale})
            }
            return fillText.call(this,text,x,y,...args)
          }
          return {label:Math.ceil(u.hp)+' / '+Math.ceil(u.max),name:u.hero.name}
        })
        const health=()=>page.waitForFunction(label=>plates.some(p=>p.text===label),unit.label)
        await health()
        const before=await point()
        await page.evaluate(()=>{
          const u=g.lockedHero()
          u.stunStart=g.time-.5
          u.stun=g.time+1
        })
        await page.waitForFunction(()=>plates.some(p=>p.text==='Stunned'))
        await health()
        const labels=await page.evaluate(()=>plates)
        const hp=labels.find(p=>p.text===unit.label),badge=labels.find(p=>p.text==='Stunned')
        assert.ok(hp.y+23<badge.y)
        assert.deepEqual(await point(),before)
        if(process.env.CAPTURE)await page.screenshot({path:'.work/crowd-stun-'+width+'.png'})
        await open()
        const box=await picker.boundingBox()
        assert.ok(box.y+box.height<=hp.y-14||box.y>=before.y+31,JSON.stringify({box,hp,before}))
        for(const id of ['#mini','#allies','#recall','#recovery','#common','#stick','#attack']){
          const b=await page.locator(id).boundingBox()
          if(!b)continue
          assert.ok(b.x>=box.x+box.width||b.x+b.width<=box.x||b.y>=box.y+box.height||b.y+b.height<=box.y,id)
        }
        if(process.env.CAPTURE)await page.screenshot({path:'.work/crowd-picker-'+width+'.png'})
        const locked=(await names()).indexOf(unit.name)
        assert.ok(locked>=0)
        await aim(locked)
        await action('Release to unlock')
        // A change in the badge stack must not move a held choice.
        await page.evaluate(()=>{g.lockedHero().stun=0})
        await page.waitForFunction(()=>!plates.some(p=>p.text==='Stunned'))
        assert.deepEqual(await picker.boundingBox(),box)
        await end()
        assert.deepEqual(await state(),['',''])
        await page.waitForFunction(()=>!plates.some(p=>p.text.includes('/')))
        assert.deepEqual(errors,[])
        console.log(width,height,'stun, selected HP, picker clearance and unlock passed')
        await page.close()
        continue
      }
      const {x,y}=await point()
      await page.touchscreen.tap(x,y)
      const [front]=await state()
      assert.ok(front)
      await page.touchscreen.tap(x,y)
      assert.deepEqual(await state(),['',''])
      await open()
      assert.equal(await choices.first().locator('img').getAttribute('alt'),front)
      if(width===320){
        const top=(await picker.boundingBox()).y
        for(const hud of ['#allies','#mini']){
          const box=await page.locator(hud).boundingBox()
          assert.ok(top>=box.y+box.height,'picker should clear '+hud)
        }
      }
      const name=await aim(1)
      assert.notEqual(name,front)
      assert.ok((await picker.innerText()).includes('Lock '+name))
      assert.equal(await picker.locator('[data-attack-ready]').count(),count)
      await action('Attack on release')
      const title=await picker.locator('b').innerText(),boxBefore=await choices.nth(1).boundingBox()
      assert.match(title,/ · [0-9]+%$/)
      await page.evaluate(()=>g.player.next=g.time+.25)
      await action('Lock only · Recovering')
      await page.evaluate(()=>g.player.next=g.time+.15)
      await action('Queue attack')
      await page.evaluate(()=>position(g.player.x+g.attackReach()+.25,g.player.y))
      await action('Lock only · Out of range')
      // A range buff ending before recovery affects all overlapping
      // targets. The row keeps their order and hit areas while warning.
      await page.evaluate(()=>{
        const u=g.player
        u.daybreakUntil=g.time+.1
        u.next=g.time+.15
        position(u.x+u.range+.25,u.y)
      })
      await picker.locator('[data-range-risk]').first().waitFor({state:'attached'})
      assert.equal(await picker.locator('[data-range-risk]').count(),count)
      await action('Range boost ending')
      assert.equal(await picker.locator('b').innerText(),title)
      assert.deepEqual(await choices.nth(1).boundingBox(),boxBefore)
      assert.equal(await picker.locator('.chosen img').getAttribute('alt'),name)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/choose-risk-'+width+'.png'})
      await page.evaluate(()=>g.settings.attackTiming=false)
      await action('Release to lock')
      assert.equal(await picker.locator('[data-attack-ready]').count(),0)
      await page.evaluate(()=>{
        g.settings.attackTiming=true
        Object.assign(g.player,{daybreakUntil:0,next:0})
        position(54,50)
      })
      await action('Attack on release')
      assert.deepEqual(await choices.nth(1).boundingBox(),boxBefore)
      assert.ok((await picker.innerText()).includes('Lock '+name))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/choose-'+width+'.png'})
      await end()
      assert.deepEqual(await state(),[name,name])
      await open()
      const locked=(await names()).indexOf(name)
      assert.notEqual(locked,-1)
      assert.equal(await choices.locator('img').count(),count)
      assert.equal(await picker.locator('[data-locked] img').getAttribute('alt'),name)
      if(height>width){
        const box=await picker.boundingBox()
        const anchor=await page.evaluate(()=>bars.get(g.lockedHero()).y)
        assert.ok(box.y+box.height<=anchor-36||box.y>=anchor+31,'picker covers the selected HP label')
      }
      if(process.env.CAPTURE)await page.screenshot({path:'.work/locked-choice-'+width+'.png'})
      await aim(locked)
      assert.ok((await picker.innerText()).includes('Unlock '+name))
      assert.equal(await picker.locator('[data-attack-ready]').count(),count-1)
      await action('Release to unlock')
      assert.equal(await choices.nth(locked).getAttribute('data-attack-ready'),null)
      await end()
      assert.deepEqual(await state(),['',''])
      await open()
      await end()
      await open()
      await aim(1)
      await end('touchCancel')
      assert.deepEqual(await state(),['',''])
      await steerAfterOpen()
      if(count===2){
        await open()
        await aim(1)
        await page.evaluate(()=>{
          const d=g.defenses.find(d=>d.team===1&&d.kind==='tower')
          const cover=Object.assign(g.add(0,'minion',{x:54,y:48},4000,0,0),{skin:'warrior0',lane:1,speed:0})
          const {x,y,focus}=d
          window.restoreTower=()=>{Object.assign(d,{x,y,focus});cover.hp=0}
          Object.assign(d,{x:56,y:50,focus:cover})
        })
        await action('Attack · Tower risk')
        assert.equal(await picker.locator('em[data-warning]').count(),1)
        if(process.env.CAPTURE)await page.screenshot({path:'.work/choose-fire-'+width+'.png'})
        await page.evaluate(()=>restoreTower())
        await action('Attack on release')
        await page.evaluate(()=>g.settings.portraits=true)
        await page.keyboard.press('l')
        assert.ok(await picker.isHidden(),'cycle must retire the pending bar choice')
        await end()
        assert.deepEqual(await state(),[await page.evaluate(()=>enemies[0].hero.name),''])
        await page.evaluate(()=>{g.lockTarget(null);g.settings.portraits=false})
        await open()
        await aim(1)
        await page.keyboard.press('x')
        await end()
        assert.deepEqual(await state(),['',''])
        // A bar choice with the other thumb must leave steering alone.
        const rect=await page.locator('#stick').boundingBox()
        const stick={x:rect.x+rect.width/2,y:rect.y+rect.height/2,id:3}
        const up={...stick,y:stick.y-30}
        await send('touchStart',stick)
        await send('touchMove',up)
        await page.waitForFunction(()=>g.input.move.y<-.9)
        await send('touchStart',up,await point())
        await picker.waitFor()
        const chosen=(await names())[1]
        const box=await choices.nth(1).boundingBox()
        await send('touchMove',up,{x:box.x+box.width/2,y:box.y+box.height/2,id:1})
        await picker.locator('span.chosen').waitFor()
        assert.ok(await page.evaluate(()=>g.input.move.y<-.9&&!g.input.camera))
        await end()
        assert.deepEqual(await state(),[chosen,chosen])
        await page.evaluate(()=>g.lockTarget(null))
        for(const [delta,index] of [[.25,0],[2,1]]){
          await open()
          const expected=(await aimEdge(delta))[index]
          await end()
          assert.deepEqual(await state(),[expected,expected])
          await page.evaluate(()=>g.lockTarget(null))
        }
      }
      if(count===5)await loseFront()
      if(count===3){
        // The release may arrive before the first resize observer callback.
        await open()
        await aim(1)
        await page.evaluate(()=>document.querySelector('#battleControls').style.left='25px')
        await end()
        assert.deepEqual(await state(),['',''])
        await page.evaluate(()=>document.querySelector('#battleControls').style.left='')
      }
      // The last slot must not move under a finger after another hero dies.
      await open()
      const [lost]=await aimEdge(.25)
      const last=await choices.last().boundingBox()
      await page.evaluate(name=>{enemies.find(u=>u.hero.name===name).life++},lost)
      await picker.locator('span.lost').waitFor()
      await action('Slide to another target')
      assert.equal(await picker.locator('b').innerText(),'Target lost')
      assert.deepEqual(await choices.last().boundingBox(),last)
      await end()
      assert.deepEqual(await state(),['',''])
      // Test the same drag in the floating stick's region. A lower bar
      // can be chosen even when the permanent portrait controls are off.
      await page.evaluate(()=>{g.settings.stickMode='follow';position(46,54)})
      await page.waitForFunction(()=>bars.get(enemies[0]).x<innerWidth/2)
      await steerAfterOpen(true)
      if(count===3)await loseFront()
      await open()
      const target=await aim(count-1)
      await end()
      assert.deepEqual(await state(),[target,target])
      const result=await page.evaluate(()=>{
        const u=g.lockedHero(),hp=u.hp
        return [step()===u,u.hp<hp]
      })
      assert.deepEqual(result,[true,true])
      assert.deepEqual(errors,[])
      console.log(width,height,'stacked bars, cancel, lost slot, joystick and live hit passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
