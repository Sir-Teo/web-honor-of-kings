const groundPoint=require('./ground-point.cjs')
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome({canvas:process.env.CANVAS==='1'})
  try{
    for(const [width,height,index] of [[1350,720,10],[1024,640,5],[740,320,10],[320,568,10]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(9000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      const pref='[name=clickCast]',quick='[name=quickCast]'
      assert.equal(await p.isChecked(pref),false)
      await press(quick)
      await press(pref)
      assert.equal(await p.isChecked(quick),false)
      if(hasTouch){
        // A mouse round trip can take more than a second on software
        // WebGL. Isolate device switching from long-press inspection.
        await p.uncheck('[name=holdSkillInfo]')
        await p.selectOption('[name=wheelHero]','152')
        await p.selectOption('[name=castSlot0]','press')
        assert.ok(await p.evaluate(()=>document.querySelector('form.settings').scrollWidth<=document.querySelector('form.settings').clientWidth+1))
      }
      await press('form.settings .gold')
      await p.reload()
      await press('#play')
      await press('.roster button:nth-child('+index+')')
      await press('#commonPick')
      await press('[data-common=sprint]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(window.game!==this){
            window.game=this
            this.bot=()=>{}
            this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,ranks:[1,1,1]})
            window.casts=[]
            // Record each actual reveal at release. The first expires
            // after two seconds and can be gone by the next mouse click.
            window.reveals=[]
            const scout=this.scout
            this.scout=function(u,...args){
              scout.call(this,u,...args)
              if(u===this.player){
                const {x,y}=this.scouts.at(-1)
                reveals.push({x,y})
              }
            }
            for(const method of ['cast','useCommon']){
              const fn=this[method]
              this[method]=function(u,...args){
                if(u===this.player)casts.push(method)
                return fn.call(this,u,...args)
              }
            }
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>0)
      const flat=await p.locator('canvas[data-layer="ground"]').count()===0
      if(process.env.CANVAS==='1')assert.ok(flat)
      assert.equal(await p.evaluate(()=>game.settings.clickCast),true)
      if(hasTouch){
        assert.equal(await p.evaluate(()=>game.settings.castByHero[game.player.hero.id][0]),'press')
        const cdp=await p.context().newCDPSession(p)
        const b=await p.locator('.spell.s0').boundingBox()
        const stick=await p.locator('#stick').boundingBox()
        const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        await touch('touchStart',[{x:b.x+b.width/2,y:b.y+b.height/2}])
        await p.waitForFunction(()=>game.input.preview)
        // A trackpad can move while a finger is still aiming.
        await p.mouse.move(width*.6,height*.5)
        assert.ok(await p.isVisible('#stick'))
        assert.ok(await p.evaluate(()=>!!game.input.preview))
        assert.deepEqual(await p.evaluate(()=>casts),[])
        await touch('touchEnd',[])
        await p.waitForFunction(()=>reveals.length===1)
        // The first mouse aim after touch must honor click-to-cast without
        // requiring a click on the field (which would order an attack).
        // Portrait follow frames the hero three world units above center.
        const y=groundPoint(width,height,0,width<height?-3:0,flat)[1]
        await p.mouse.move(width*.7,y)
        assert.equal(await p.isVisible('#stick'),false)
        await p.keyboard.press('e')
        await p.waitForFunction(()=>game.input.preview?.x>.9)
        assert.deepEqual(await p.evaluate(()=>casts),['cast'])
        await p.mouse.click(width*.7,y)
        assert.deepEqual(await p.evaluate(()=>casts),['cast','cast'])
        const home={x:stick.x+stick.width/2,y:stick.y+stick.height/2}
        await touch('touchStart',[home])
        assert.ok(await p.isVisible('#stick'))
        await touch('touchMove',[{x:home.x+38,y:home.y}])
        await p.waitForFunction(()=>game.input.move.x>.98&&!game.input.camera)
        await p.mouse.move(width*.6,height*.5)
        assert.ok(await p.isVisible('#stick'))
        await touch('touchCancel',[])
        await p.waitForFunction(()=>!game.input.move.x)
        await p.keyboard.press('g')
        assert.equal(await p.isVisible('#stick'),false)
        await p.waitForFunction(()=>document.querySelector('#castHint').textContent.includes('Left-click'))
        await p.keyboard.press('Escape')
        assert.deepEqual(await p.evaluate(()=>casts),['cast','cast'])
        if(await p.isVisible('#combatStats')){
          // A tap on the actual portrait must still reach Stats, even
          // though switching layouts hides that button on touch.
          await p.tap('#combatStats')
          await p.waitForSelector('.pauseMenu')
          assert.equal(await p.textContent('.pauseMenu nav [aria-pressed=true]'),'Stats')
        }
      }else if(index===5){
        await p.keyboard.down('e')
        await p.waitForFunction(()=>game.player.chargingAt!=null&&game.input.shape.reach>5)
        assert.deepEqual(await p.evaluate(()=>casts),[])
        await p.keyboard.up('e')
        await p.waitForFunction(()=>game.player.cd[1]>game.time)
      }else{
        const target=groundPoint(width,height,3,-2,flat)
        const click=options=>p.mouse.click(...target,options)
        const aimed=()=>p.waitForFunction(()=>game.input.preview&&document.querySelector('#castHint').textContent.includes('Left-click'))
        const canceled=()=>p.waitForFunction(()=>!game.input.preview&&!document.querySelector('.aiming'))
        await p.keyboard.press('q')
        await aimed()
        assert.match(await p.innerText('#keys'),/Cancel aim/)
        await p.keyboard.press('e')
        await p.waitForSelector('.s1.aiming')
        await p.keyboard.press('e')
        await canceled()
        assert.match(await p.innerText('#keys'),/Move \/ attack/)
        await p.click('.s0')
        await aimed()
        await click({button:'right'})
        await canceled()
        assert.ok(await p.evaluate(()=>!game.input.order&&!casts.length))
        await p.keyboard.press('q')
        await p.keyboard.press('Escape')
        await canceled()
        await p.click('.s0')
        await aimed()
        await p.mouse.move(...target)
        await p.waitForFunction(()=>game.input.preview.x>0&&game.input.preview.y<0)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/click-cast.jpg'})
        await p.mouse.down()
        await canceled()
        await p.waitForFunction(()=>reveals.length===1)
        const hit=await p.evaluate(()=>reveals[0])
        assert.ok(Math.hypot(hit.x-53,hit.y-48)<.05)
        assert.equal(await p.evaluate(()=>!!game.input.attack),false)
        await p.mouse.up()
        await p.evaluate(()=>{
          game.player.cd[0]=game.player.busy=0
          Object.assign(game.heroes[5],{x:52,y:50,revealed:100})
          Object.assign(game.heroes[6],{x:50,y:55,revealed:100})
        })
        const portrait='#portraits button:nth-child(2)'
        await p.waitForSelector(portrait)
        await p.keyboard.press('q')
        await p.hover(portrait)
        await p.waitForSelector(portrait+'.chosen')
        await p.evaluate(()=>{game.heroes[6].y=80})
        await p.waitForSelector(portrait,{state:'hidden'})
        // The same cursor is now over the field. A click must not turn
        // an invalid portrait cast into an area spell on the ground.
        await p.mouse.down()
        await canceled()
        await p.mouse.up()
        assert.deepEqual(await p.evaluate(()=>casts),['cast'])
        await p.evaluate(()=>{game.heroes[6].y=55})
        await p.waitForSelector(portrait)
        await p.keyboard.press('q')
        await p.click(portrait)
        await canceled()
        // Wang Zhaojun reveals the area on spell release, after the windup.
        await p.waitForFunction(()=>reveals.length===2)
        assert.ok(await p.evaluate(()=>reveals[1].y===55&&!game.lockedHero()))
        await p.keyboard.press('g')
        assert.ok(await p.evaluate(()=>!game.player.sprintUntil))
        await click()
        await canceled()
        assert.ok(await p.evaluate(()=>game.player.sprintUntil>game.time))
        await p.keyboard.down('Shift')
        await p.keyboard.down('e')
        await p.waitForFunction(()=>game.input.preview)
        assert.deepEqual(await p.evaluate(()=>casts),['cast','cast','useCommon'])
        await p.keyboard.up('e')
        await p.keyboard.up('Shift')
        await canceled()
        assert.deepEqual(await p.evaluate(()=>casts),['cast','cast','useCommon','cast'])
        await p.keyboard.press('r')
        await press('#pause')
        await press('.pauseMenu nav button:nth-child(3)')
        assert.ok(await p.isChecked(pref))
        await press(quick)
        assert.equal(await p.isChecked(pref),false)
        assert.ok(await p.evaluate(()=>game.settings.quickCast&&!game.settings.clickCast))
        await press('#resume')
        await canceled()
        await p.waitForFunction(()=>!game.player.shotReady)
        await p.keyboard.down('r')
        assert.equal(await p.evaluate(()=>casts.length),5)
        await p.keyboard.up('r')
      }
      assert.deepEqual(errors,[])
      console.log(width,height,flat?'Canvas':'WebGL',hasTouch?'Touch release and mouse/keyboard handoff':index===5?'Ying charge':'Click to cast, portraits and live settings','OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
