// A disappearing target must not turn a directed lift into a generic
// attack, even when another visible enemy is under the crosshair.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,preciseAttack,precisionCast] of [[844,390,'precise','lift'],[390,844,'fan','adaptive'],[320,568,'precise','lift']]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(12000)
      await page.addInitScript(settings=>localStorage.setItem('hok.preferences',JSON.stringify(settings)),
        {preciseAttack,precisionCast,autoAttack:false,autoBuy:false})
      await page.route('**/game.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('matchTeams(pick,pool)',
          '[[169,117,105,166,184],[109,193,123,167,537]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
        await route.fulfill({response,body})
      })
      await page.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            Object.assign(p,{x:50,y:50})
            window.foe=Object.assign(g.heroes[5],{x:55,y:50})
            window.creep=Object.assign(g.add(1,'minion',{x:55,y:50.8},4000,10,2),{skin:'wizard1',stun:100})
            window.repaint=()=>frame(last)
            window.advance=()=>frame(last+1000/tickRate)
          }`)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.tap('#play')
      const ranged=await page.evaluate(async()=>(await import('./heroes.js')).heroes.findIndex(h=>h.id===169))
      await page.locator('.roster button').nth(ranged).tap()
      await page.tap('.confirm button')
      await page.waitForSelector('#score time')
      await page.evaluate(()=>advance())
      const cdp=await page.context().newCDPSession(page)
      const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const b=await page.locator('#attack').boundingBox()
      const start={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
      const aim={...start,x:start.x+b.width*.68*5/16}
      async function aimAtFoe(){
        await send('touchStart',start)
        await send('touchMove',aim)
        assert.ok(await page.evaluate(()=>game.input.precision?.target===foe))
      }
      async function noStrike(reason){
        assert.ok(await page.evaluate(()=>{
          advance()
          return !game.lockedTarget()&&!game.player.lastStrike&&!game.input.bufferedAttack&&
            !game.input.precision&&game.attackTarget()===creep
        }),reason)
      }

      // All of these changes can arrive before the next simulation tick.
      // Empty aim must retire a smart-target warning immediately.
      const left={...start,x:start.x-b.width*.6}
      const hint=async text=>{
        const caption=page.locator('#status span[data-attack-aim]')
        await page.evaluate(()=>repaint())
        assert.equal(await caption.textContent(),text)
        const desc=await page.locator('#attack').getAttribute('aria-description')
        assert.ok(desc.includes(text.replace('\n',' · ')))
        assert.ok(await caption.evaluate(el=>{
          const r=el.getBoundingClientRect()
          return r.left>=0&&r.right<=innerWidth&&r.height>0&&el.scrollWidth<=el.clientWidth+1
        }))
      }
      const foeName=await page.evaluate(()=>{
        const d=game.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
        const cover=Object.assign(game.add(0,'minion',{x:54,y:48},4000,0,0),{skin:'warrior0',lane:1,speed:0})
        const {x,y,focus}=d
        window.restore=()=>{Object.assign(d,{x,y,focus});cover.hp=0}
        Object.assign(d,{x:56,y:50,focus:cover})
        return foe.hero.name
      })
      const danger=page.locator('#attack[data-tower-risk]')
      await page.evaluate(()=>advance())
      assert.equal(await danger.count(),1)
      await send('touchStart',start)
      await send('touchMove',left)
      await page.waitForFunction(()=>game.input.precision?.x<0)
      await hint('No target')
      assert.equal(await danger.count(),0)
      await send('touchMove',aim)
      await page.waitForFunction(()=>game.input.precision?.target===foe)
      await hint(foeName+'\nRelease to attack')
      assert.equal(await danger.count(),1)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/precision-ready-'+width+'.png'})
      await page.evaluate(()=>{game.player.next=game.time+.4})
      await hint(foeName+'\nQueue in 0.3s')
      assert.equal(await danger.count(),0)
      await page.evaluate(()=>game.player.stun=game.time+1)
      await hint(foeName+'\nAttack in 1.0s')
      assert.equal(await danger.count(),0)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/precision-stun-'+width+'.png'})
      await page.evaluate(()=>{game.player.stun=0;game.player.next=game.time+.15})
      await hint(foeName+'\nRelease to queue')
      assert.equal(await danger.count(),1)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/precision-queue-'+width+'.png'})
      await page.evaluate(()=>{game.settings.attackTiming=false;repaint()})
      assert.equal(await page.locator('[data-attack-aim]').count(),0)
      assert.equal(await page.locator('#attack[data-precision-hint]').count(),0)
      await send('touchCancel')
      await page.evaluate(()=>{
        restore()
        game.settings.attackTiming=true
        game.player.next=0
        advance()
      })
      assert.ok(await page.evaluate(()=>!game.input.precision&&!game.input.lock&&!game.player.lastStrike))

      // A red release clears the saved lock. A portrait touched before
      // the gesture must not restore a lock or reserve an attack on lift.
      await page.evaluate(()=>{game.lockTarget(creep);advance()})
      const face=await page.locator('#portraits button:first-child').boundingBox()
      const held={x:face.x+face.width/2,y:face.y+face.height/2,id:2}
      const empty={...start,x:start.x-b.width*.6}
      await send('touchStart',held)
      await send('touchStart',held,start)
      await send('touchMove',held,empty)
      assert.ok(await page.evaluate(()=>game.lockedTarget()===creep&&
        game.input.precision&&!game.input.precision.pending&&!game.input.precision.target))
      await hint('Release to clear lock')
      await send('touchEnd',empty)
      assert.ok(await page.evaluate(()=>!game.lockedTarget()))
      await send('touchEnd')
      assert.ok(await page.evaluate(()=>!game.lockedTarget()&&!game.input.bufferedAttack),
        'an older portrait press overrode the precision unlock')

      await aimAtFoe()
      await page.evaluate(()=>{
        foe.hiddenUntil=game.time+2
        advance()
      })
      assert.ok(await page.evaluate(()=>!game.input.precision.target&&game.preciseTarget(game.input.precision)===creep))
      const status=page.locator('#status.pursuitEnded span')
      assert.equal(await status.textContent(),'Target lost · Aim again')
      assert.ok(await status.evaluate(el=>{
        const r=el.getBoundingClientRect()
        return r.left>=0&&r.right<=innerWidth&&r.height>0
      }))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/target-loss-aim-'+width+'.png'})
      await send('touchEnd')
      await noStrike('fading before release redirected the crosshair')
      assert.equal(await status.count(),0)

      await page.evaluate(()=>{foe.hiddenUntil=0})
      await aimAtFoe()
      await send('touchEnd')
      assert.ok(await page.evaluate(()=>game.lockedTarget()===foe))
      // Earlier hits in the next step resolve after the input is sampled,
      // but before the player chooses an attack.
      await page.evaluate(()=>game.later(null,.01,()=>game.hurt(game.heroes[1],foe,1e6,false,true)))
      await noStrike('defeat after release redirected the queued attack')

      // A deliberate new gesture can still attack the surviving minion.
      await send('touchStart',start)
      await send('touchMove',aim)
      assert.ok(await page.evaluate(()=>game.input.precision?.target===creep))
      await send('touchEnd')
      assert.ok(await page.evaluate(()=>{
        advance()
        return game.lockedTarget()===creep&&game.player.lastStrike?.target===creep
      }))
      // A committed enemy move can cancel a tap even with walking Lead
      // disabled. Compare the touch wheel, portrait and queued sword.
      await page.evaluate(()=>{
        game.lockTarget(null)
        creep.hp=0
        game.settings.leadAim=false
        for(let i=0;i<36;i++)advance()
        Object.assign(game.player,{x:49,y:44})
      })
      for(const [index,age,gap,risk] of [
        [6,3,1,'Enemy leaving range'],[7,13,.6,'Takeoff breaks lock'],[8,16,.3,'Enemy leaving range'],
        [9,0,.75,'Enemy leaving range']
      ]){
        const name=await page.evaluate(({index,age,gap})=>{
          const u=game.player
          game.lockTarget(null)
          window.runner=game.heroes[index]
          Object.assign(runner,{x:u.x+game.attackReach()-gap,y:u.y,ranks:[1,1,1],revealed:100})
          if(index===8){
            game.toggleRecall(runner)
            advance()
            game.toggleRecall(runner)
          }else if(!game.cast(runner,index===9?0:index===7?2:1,{x:1,y:0}))throw Error('Missing enemy cast')
          for(let i=0;i<age;i++)advance()
          u.next=game.time+5/30
          repaint()
          return runner.hero.name
        },{index,age,gap})
        const face=page.locator('#portraits button').nth(index-5)
        assert.equal(await face.getAttribute('title'),'Lock and attack '+name+' · '+risk)
        await send('touchStart',start)
        await send('touchMove',{...start,x:start.x+b.width*.68*7.5/16})
        await page.waitForFunction(()=>game.input.precision?.target===runner)
        await hint(name+'\n'+risk)
        if(process.env.CAPTURE)await page.screenshot({path:'.work/precision-risk-'+index+'-'+width+'.png'})
        await send('touchCancel')
        await page.evaluate(()=>repaint())
        await face.tap()
        await page.evaluate(()=>repaint())
        const sword=page.locator('#attack[data-swing-risk]')
        assert.equal(await sword.count(),1)
        assert.ok((await sword.getAttribute('aria-description')).includes('Attack queued · '+name+' · '+risk))
        if(index===9&&width===320)assert.ok(await page.evaluate(()=>{
          const proto=CanvasRenderingContext2D.prototype,{fillText}=proto
          const chat=document.querySelector('#shareSkill').getBoundingClientRect()
          const label=Math.ceil(runner.hp)+' / '+Math.ceil(runner.max)
          let right
          proto.fillText=function(text,x,y,max){
            if(this.canvas.id==='overlay'&&text===label){
              const matrix=this.getTransform()
              right=x+matrix.e/matrix.a+Math.min(this.measureText(text).width,max)/2
            }
            return fillText.apply(this,arguments)
          }
          try{repaint()}finally{proto.fillText=fillText}
          return chat.width>0&&right<chat.left
        }),'the locked HP digits stay clear of team chat')
        if(process.env.CAPTURE&&(index===6||index===9))await page.screenshot({path:'.work/precision-swing-'+(index===9?'thunder-':'')+width+'.png'})
        assert.ok(await page.evaluate(()=>{
          for(let i=0;i<5;i++)advance()
          const lost=!game.input.bufferedAttack&&game.player.lastStrike?.target!==runner
          runner.hp=0
          advance()
          return lost
        }))
        assert.equal(await sword.count(),0)
      }
      assert.deepEqual(errors,[])
      console.log(width,height,preciseAttack,precisionCast,'loss before and after lift, fresh attack passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
