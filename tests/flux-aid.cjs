const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')

async function run(){
  const queue=process.env.FLUX_QUEUE==='1'
  const browser=await launch()
  try{
    for(const [width,height,canvas] of queue?[[740,320,true]]:[[844,390,false],[320,568,true],[390,844,false],[1280,720,false]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(13000)
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      await press('[aria-controls=optionsSkills]')
      await press('[name=holdSkillInfo]')
      await press('.settings .gold')
      await press('#play')
      await press('.roster button:has-text("Sun Bin")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        // Freeze the shot until the player has released the skill.
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=90
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          Object.assign(this.player,{x:50,y:50,ranks:[1,1,1],level:4,common:'flash'})
          window.ally=Object.assign(this.heroes[1],{x:54,y:50,max:4000,hp:4000,shield:0,spirit:0,enlightenment:0,vanguardAt:95})
          // Suppress spontaneous shield refreshes in this fixed-damage case.
          ally.earth=95
          if(ally.hero.id===152)ally.combatUntil=95
          const d=this.defenses.find(d=>d.team&&d.kind==='tower')
          Object.assign(d,{x:60,y:50,atk:800})
          this.attack(d,ally)
          this.shots.at(-1).damage=800
          window.advance=n=>{for(let i=0;i<n;i++)tick.call(this,1/30)}
        }
        const proto=CanvasRenderingContext2D.prototype,clear=proto.clearRect,fill=proto.fillText
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay')window.estimate=null
          return clear.apply(this,args)
        }
        proto.fillText=function(text,x,y,...args){
          if(this.canvas.id==='overlay'&&text.startsWith?.('+200 · '))window.estimate={text,x,y,w:this.measureText(text).width}
          return fill.call(this,text,x,y,...args)
        }
      })
      await press('.confirm button')
      const skill='.spell.s1',who='#allies .teammate:first-child'
      const ready=()=>p.waitForSelector(skill+'[data-aid="Time Flux"]')
      const clear=()=>p.waitForSelector('[data-aid]',{state:'detached'})
      await ready()
      assert.equal(await p.locator('#battleControls [data-aid]').count(),2)
      assert.match(await p.getAttribute(skill,'aria-description'),/Incoming fire · Time Flux for .* · About 200 HP in 2s/)
      assert.match(await p.getAttribute(who,'aria-label'),/Time Flux in range/)
      const icon=await p.locator(who+' .allyRing').evaluate(b=>getComputedStyle(b,'::before').backgroundImage)
      assert.ok(icon.includes('118-1.png'),icon)
      await p.evaluate(()=>Object.assign(ally,{shield:200,shieldUntil:92}))
      await p.waitForFunction(()=>document.querySelector('.spell.s1').getAttribute('aria-description')?.includes('About 150 HP in 2s'))
      await p.evaluate(()=>ally.shield=800)
      await clear()
      await p.evaluate(()=>ally.shield=0)
      await ready()
      await p.evaluate(()=>game.player.stun=91)
      await clear()
      await p.evaluate(()=>game.player.stun=0)
      await ready()
      await p.evaluate(()=>ally.x=58.1)
      await clear()
      await p.evaluate(()=>ally.x=54)
      await ready()
      const {down,up}=await skillGesture(p,p.locator(skill),hasTouch)
      await down()
      await p.waitForFunction(()=>window.estimate)
      assert.equal(await p.getAttribute(who,'data-coverage'),'Time Flux')
      assert.equal(await p.textContent(who+' .allyGain'),'+200')
      assert.match(await p.getAttribute(who,'aria-description'),/\+200 HP in 2s/)
      const mark=await p.evaluate(()=>window.estimate)
      assert.ok(mark.x>mark.w/2&&mark.x<width-mark.w/2&&mark.y>9&&mark.y<height-9)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/flux-aim'+width+'.jpg'})
      // Holding through a short disable delays the return even when
      // the amount is unchanged. The portrait must update between ticks.
      await p.evaluate(()=>game.player.stun=90.2)
      await p.waitForFunction(()=>window.estimate?.text==='+200 · 2.2s')
      assert.match(await p.getAttribute(who,'aria-description'),/\+200 HP in 2\.2s/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/flux-queue-'+width+'.png'})
      if(queue){
        await up()
        await p.waitForSelector('.spell.s1[data-queued]')
        await p.waitForFunction(()=>window.estimate?.text==='+200 · 2.2s')
        // Canceling the saved cast clears both the field and the portrait.
        await press('#cancelQueued')
        await p.waitForFunction(()=>!game.input.bufferedSkill&&!window.estimate)
        assert.equal(await p.getAttribute(who,'data-coverage'),null)
        assert.equal(await p.getAttribute(who,'aria-description'),null)
        await press(skill)
        await p.waitForSelector('.spell.s1[data-queued]')
        await p.evaluate(()=>advance(3))
        await p.waitForFunction(()=>window.estimate?.text==='+200 · 2.1s')
        assert.match(await p.getAttribute(who,'aria-description'),/\+200 HP in 2\.1s/)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/flux-reserved-'+width+'.png'})
        // Target eligibility can still change after the player lifts their finger.
        await p.evaluate(()=>ally.x=58.1)
        await p.waitForFunction(()=>!window.estimate)
        assert.equal(await p.getAttribute(who,'data-coverage'),null)
        await p.evaluate(()=>ally.x=54)
        await p.waitForFunction(()=>window.estimate?.text==='+200 · 2.1s')
        assert.equal(await p.textContent(who+' .allyGain'),'+200')
        await p.evaluate(()=>advance(3))
        await p.waitForFunction(()=>!game.input.bufferedSkill&&!window.estimate)
        assert.equal(await p.getAttribute(who,'data-coverage'),null)
        assert.ok(await p.evaluate(()=>Math.abs(ally.flux.until-92.2)<1e-8))
        await p.evaluate(()=>advance(61))
        assert.equal(await p.evaluate(()=>game.player.healing),200)
        assert.deepEqual(errors,[])
        console.log(width,height,'Time Flux cancel, queued coverage and recovery passed')
        await p.close()
        continue
      }
      await p.evaluate(()=>game.player.stun=0)
      await p.waitForFunction(()=>window.estimate?.text==='+200 · 2s')
      assert.match(await p.getAttribute(who,'aria-description'),/\+200 HP in 2s/)
      await up()
      await clear()
      await p.waitForSelector(who+'[data-coverage]',{state:'detached'})
      assert.equal(await p.evaluate(()=>ally.flux?.until),92)
      // Inspect the caster while the ally is taking the tower shot.
      // The penalty ends before Flux pays, so the full 100 HP is due.
      await p.evaluate(()=>{
        const u=game.player
        u.wounded=91
        game.hurt(game.heroes[5],u,400,false,true)
        window.afterHit=u.hp
      })
      const tile='#buffs [data-effect=flux]'
      await p.waitForSelector(tile+'[aria-label*="+100 HP"]')
      assert.match(await p.getAttribute(tile+' img','src'),/118-1.png$/)
      await p.evaluate(()=>advance(31))
      await p.waitForSelector(tile+'[data-timer="1.0s"]')
      const send=hasTouch&&await require('./send-touch.cjs')(p)
      if(hasTouch){
        const {x,y,width:w,height:h}=await p.locator(tile+' img').boundingBox()
        await send('touchStart',{id:1,x:x+w/2,y:y+h/2})
      }else await p.hover(tile)
      await p.waitForSelector('#effectInfo[data-effect=flux]')
      assert.match(await p.innerText('#effectInfo p'),/400 HP lost after shields.*recover 25%/)
      await p.evaluate(()=>advance(28))
      await p.waitForSelector(tile+'[data-timer="0.1s"]')
      assert.equal(await p.innerText('#effectInfo b'),'0.1s · +100 HP')
      assert.equal(await p.getAttribute(tile,'aria-label'),'Sun Bin · Time Flux · 0.1s · +100 HP')
      assert.equal(await p.textContent(tile+' b:first-of-type'),'Time Flux · 0.1s')
      assert.ok(await p.locator('#effectInfo').evaluate(el=>{
        const box=el.getBoundingClientRect()
        return box.left>=0&&box.right<=innerWidth&&box.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth+1
      }))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/flux-return-'+width+'.png'})
      await p.evaluate(()=>advance(4))
      await p.waitForFunction(()=>!window.estimate&&!ally.flux)
      assert.equal(await p.evaluate(()=>game.player.hp-afterHit),100)
      await p.waitForFunction(()=>document.querySelector('#effectInfo b').textContent==='Ended')
      if(hasTouch)await send('touchEnd')
      else await p.mouse.move(1,1)
      await p.waitForSelector(tile,{state:'detached'})
      assert.equal(await p.evaluate(()=>game.player.healing),200)
      assert.deepEqual(errors,[])
      console.log(width,height,'Time Flux cue, preview, cast and delayed recovery passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
