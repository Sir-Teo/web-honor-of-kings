const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launch()
  const layouts=[[1280,720,false]]
  if(browser.browserType().name()==='chromium')
    layouts.push([740,320,true],[540,390,true],[390,320,true],[320,568,true],[390,844,true],
      [390,540,true],[600,640,true],[1024,1366,true])
  try{
    for(const [width,height,hasTouch] of layouts){
      const p=await browser.newPage({viewport:{width,height},hasTouch,isMobile:hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Daji")')
      if(height===540||height===640||height===1366)await p.evaluate(()=>{
        const s=document.documentElement.style
        s.setProperty('--safe-insets','8px 16px 16px 16px')
        s.setProperty('--safe-width','calc(100vw - 32px)')
        s.setProperty('--safe-height','calc(100dvh - 24px)')
      })
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.g=this
            this.wave=Infinity;this.bot=()=>{};this.defend=()=>{}
            Object.assign(this.player,{x:50,y:50,ranks:[1,1,1]})
            this.heroes.slice(5).forEach((e,i)=>Object.assign(e,{x:52+i,y:50,revealed:100}))
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      const buttons='#portraits button'
      const first=buttons+':first-child',last=buttons+':last-child'
      await p.waitForSelector(last)
      assert.equal(await p.locator(buttons+':visible').count(),5)
      const center=async s=>{
        const {x,y,width,height}=await p.locator(s).boundingBox()
        return {x:x+width/2,y:y+height/2}
      }
      for(const b of await p.locator(buttons).all()){
        assert.ok(await b.evaluate(b=>{
          const {x,y,width,height}=b.getBoundingClientRect()
          return x>=0&&y>=0&&x+width<=innerWidth&&y+height<=innerHeight&&document.elementFromPoint(x+width/2,y+height/2)===b
        }))
      }
      if(hasTouch)await press(first)
      else{
        await p.keyboard.press('l')
        await p.keyboard.press('l')
        await p.waitForFunction(()=>g.lockedHero()===g.heroes[6])
        await press(first)
      }
      await p.waitForFunction(()=>g.lockedHero()===g.heroes[5])
      const start=await center('.spell.s1'),end=await center(last)
      const client=hasTouch&&await p.context().newCDPSession(p)
      const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
      if(hasTouch){
        // A primary touch can generate its native click at the new
        // position after the pressed portrait leaves the battlefield.
        const second=buttons+':nth-child(2)'
        const slot=await center(second)
        await touch('touchStart',slot)
        await p.evaluate(()=>{g.heroes[6].x=85})
        await p.waitForSelector(second,{state:'hidden'})
        assert.deepEqual(await center(last),end)
        await touch('touchEnd')
        await p.waitForFunction(()=>document.querySelector('#portraits button:nth-child(2)').hidden)
        assert.ok(await p.evaluate(()=>g.lockedHero()===g.heroes[5]))
        await p.evaluate(()=>{g.heroes[6].x=53})
        await p.waitForSelector(second)
        const joy={...await center('#stick'),id:1}
        const tap={...await center(first),id:2}
        await touch('touchStart',joy)
        await touch('touchStart',joy,tap)
        await touch('touchEnd',tap)
        await touch('touchEnd')
        assert.equal(await p.evaluate(()=>g.lockedHero()),null)
        await press(first)
        await touch('touchStart',start)
        await p.waitForFunction(()=>g.input.autoAim&&g.input.castTarget===g.heroes[5])
        await touch('touchMove',{x:start.x-30,y:start.y})
        await p.waitForSelector('#cancelCast:visible')
        await touch('touchMove',await center('#cancelCast'))
        await p.waitForSelector('#cancelCast.active')
        await touch('touchEnd')
        assert.equal(await p.evaluate(()=>g.player.cd[1]),0)
        await touch('touchStart',start)
        await touch('touchMove',end)
        await p.waitForSelector(last+'.chosen')
        assert.ok(await p.evaluate(()=>g.input.castTarget===g.heroes[9]))
        await touch('touchEnd')
      }else{
        await p.mouse.move(start.x,start.y)
        await p.keyboard.down('e')
        await p.mouse.move(end.x,end.y,{steps:3})
        await p.waitForSelector(last+'.chosen')
        assert.ok(await p.evaluate(()=>g.input.castTarget===g.heroes[9]))
        await p.keyboard.up('e')
      }
      await p.waitForFunction(()=>g.heroes[9].stun>g.time)
      assert.ok(await p.evaluate(()=>g.lockedHero()===g.heroes[5]&&g.heroes[5].stun===0))
      if(hasTouch)await press(first)
      else await p.keyboard.press('x')
      assert.ok(await p.evaluate(()=>g.lockedHero()===null))
      await press(last)
      await p.evaluate(()=>Object.assign(g.heroes[9],{revealed:0,hiddenUntil:100}))
      await p.waitForSelector(last,{state:'hidden'})
      assert.ok(await p.evaluate(()=>!g.input.lock))
      // Hold combat still so a cast, a pursuit or even a single mana
      // deduction is observable independently of regen and other units.
      const original=await p.evaluate(()=>{
        g.tick=()=>{}
        g.player.busy=0
        Object.assign(g.heroes[9],{hiddenUntil:0,revealed:100})
        g.heroes[6].x=85
        g.lockHero(g.heroes[5])
        return g.player.mana
      })
      const arrive=buttons+':nth-child(2)'
      await p.waitForSelector(arrive,{state:'hidden'})
      const begin=async()=>{
        const pos=await center('.spell.s0')
        if(hasTouch)await touch('touchStart',pos)
        else{
          await p.mouse.move(pos.x,pos.y)
          await p.keyboard.down('q')
        }
        await p.waitForFunction(()=>!!g.input.preview)
      }
      const aim=async selector=>{
        const pos=await center(selector)
        if(hasTouch)await touch('touchMove',pos)
        else await p.mouse.move(pos.x,pos.y)
        await p.waitForSelector(selector+'.chosen')
      }
      const release=()=>hasTouch?touch('touchEnd'):p.keyboard.up('q')
      if(hasTouch){
        // An objective can replace the signals while a skill is held.
        // A slight adjustment must keep aiming at the original enemy.
        await p.evaluate(()=>{
          g.heroes[6].x=53
          Object.assign(g.player,{azure:g.time+30,crimson:g.time+30})
          g.notice('Defend Mid Lane high ground tower')
        })
        await p.waitForSelector('#buffs .azure')
        await p.waitForSelector(arrive)
        await begin()
        await aim(arrive)
        const socket=await center(arrive)
        const anchors=()=>p.evaluate(()=>[...document.querySelectorAll(
          '#portraits button,#cancelCast,#buffs .azure img,#status>span'
        )].map(el=>{
          const {x,y,width,height}=el.getBoundingClientRect()
          return [x,y,width,height]
        }))
        const home=await anchors()
        for(const [panel,offset] of [['portal',2],['summon',-2],['none',1]]){
          await p.evaluate(panel=>{
            g.portal.owner=panel==='portal'?g.player:null
            g.player.summonUntil=panel==='summon'?g.time+30:0
          },panel)
          await p.waitForSelector(panel==='none'?'#directSignals button':'#'+panel)
          assert.deepEqual(await anchors(),home,width+' moving controls during '+panel)
          await touch('touchMove',{x:socket.x+offset,y:socket.y+1})
          await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
          assert.ok(await p.evaluate(()=>g.input.castTarget===g.heroes[6]))
          assert.ok(await p.evaluate(()=>[...document.querySelectorAll(
            '#portraits button,#buffs [data-effect],#summon button,#portal,#allies button'
          )].every(b=>{
            const r=b.getBoundingClientRect()
            if(!r.width)return true
            if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))return false
            if(!b.matches('#portraits button'))return true
            return [...document.querySelectorAll('#summon button,#portal')].every(o=>{
              const s=o.getBoundingClientRect()
              return !s.width||s.left>=r.right||s.right<=r.left||s.top>=r.bottom||s.bottom<=r.top
            })
          })),width+' covered target or effect during '+panel)
        }
        await touch('touchCancel')
        await p.evaluate(()=>{g.heroes[6].x=85})
        await p.waitForSelector(arrive,{state:'hidden'})
      }
      const rejected=async()=>{
        await p.waitForFunction(()=>g.input.castError==='Target unavailable'&&!g.input.castTarget)
        await release()
        assert.ok(await p.evaluate(mana=>!g.input.preview&&!g.player.cd[0]&&g.player.mana===mana&&
          !g.input.bufferedSkill&&!g.input.order&&g.lockedHero()===g.heroes[5],original))
      }
      await begin()
      await aim(last)
      const held=await center(last)
      await p.evaluate(()=>{g.heroes[6].x=53})
      await p.waitForSelector(arrive)
      assert.deepEqual(await center(last),held)
      await p.evaluate(()=>Object.assign(g.heroes[9],{revealed:0,hiddenUntil:100}))
      await p.waitForSelector(last,{state:'hidden'})
      await rejected()
      assert.equal(await p.locator(last).evaluate(b=>b.style.getPropertyValue('--hp')),'')
      // A brief loss of vision must not re-arm a stationary drag when
      // the same enemy returns to the reserved slot before release.
      await begin()
      await aim(arrive)
      await p.evaluate(()=>Object.assign(g.heroes[6],{revealed:0,hiddenUntil:100}))
      await p.waitForSelector(arrive,{state:'hidden'})
      await p.evaluate(()=>Object.assign(g.heroes[6],{revealed:100,hiddenUntil:0}))
      await p.waitForSelector(arrive)
      assert.ok(!await p.locator(arrive+'.chosen').count(),'returning enemy reclaimed the drag')
      await rejected()
      await begin()
      await aim(arrive)
      await p.evaluate(()=>{g.heroes[6].life++})
      await rejected()
      await begin()
      await aim(arrive)
      await p.evaluate(()=>{g.heroes[6].x=85})
      await p.waitForSelector(arrive,{state:'hidden'})
      await rejected()
      await begin()
      await p.evaluate(()=>{g.heroes[6].x=53})
      await p.waitForSelector(arrive)
      await aim(arrive)
      await p.evaluate(()=>{g.heroes[6].x=85})
      await p.waitForSelector(arrive,{state:'hidden'})
      await aim(first)
      assert.ok(await p.evaluate(()=>g.input.castTarget===g.heroes[5]&&!g.input.castError))
      await release()
      assert.ok(await p.evaluate(mana=>g.player.cd[0]>g.time&&g.player.mana===mana-g.player.hero.cost[0],original))
      if(hasTouch){
        // A portrait appearing under a stationary finger must not
        // capture a free aim on the final pointerup.
        const pos=await center(first)
        await p.evaluate(()=>{
          g.player.busy=g.player.cd[0]=0
          g.heroes.slice(5).forEach(e=>{e.x=85})
          g.player.stun=g.time+.15
        })
        await p.waitForSelector(first,{state:'hidden'})
        await begin()
        await touch('touchMove',pos)
        await p.waitForFunction(()=>!g.input.autoAim&&!!g.input.preview)
        await p.evaluate(()=>{g.heroes[5].x=52})
        await p.waitForSelector(first)
        assert.deepEqual(await center(first),pos)
        // Some devices round the lift independently of the last move.
        if(width<height)await p.evaluate(()=>{
          window.addEventListener('pointerup',e=>{
            Object.defineProperty(e,'clientX',{value:e.clientX+.5})
          },{capture:true,once:true})
        })
        await release()
        assert.ok(await p.evaluate(()=>!!g.input.bufferedSkill?.aim&&!g.input.bufferedSkill.portrait))
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'portrait lock, arrivals, concealment, range, life and retargeting OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
