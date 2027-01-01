const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[390,844],[740,320],[320,568]]){
      const touch=width<1000,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(10000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      const key=k=>p.keyboard.press(k)
      const capture=async label=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/camp-'+label+width+'.jpg'})
      }
      const inspect=async label=>{
        await p.waitForFunction(()=>document.querySelector('.campTerrain>img')?.naturalWidth>0)
        const active=label!=='walk'
        assert.equal(await p.locator('.jungleZones polygon').count(),active?4:0)
        if(active)assert.match(await p.textContent('.jungleRule'),/15% less damage until 4:00/)
        await capture(label)
        assert.equal(await p.locator('.campTerrain>img').evaluate(img=>getComputedStyle(img).objectFit),'fill')
        assert.equal(await p.locator('[data-site]').count(),16)
        assert.equal(await p.locator('[data-camp]').count(),8)
        const fit=await p.locator('dialog[open]').evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
        assert.ok(fit.every(d=>d<2),width+' overflow '+fit)
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){window.game=this}
      })
      await press('#heroes')
      await press('#practice')
      await press('.practicePicker .gold')
      await p.waitForFunction(()=>window.game?.practice)
      if(touch)await press('#training')
      else await key('7')
      if(touch)await press('[data-jungle]')
      else await key('j')
      await inspect('drill')
      assert.equal(await p.locator('.campPath').count(),0)
      assert.equal(await p.textContent('[data-start]'),'Start camp drill')
      assert.match(await p.textContent('.campInfo'),/107 solo gold · 181 XP · \+225 HP · 90s respawn/)
      assert.match(await p.textContent('.campInfo'),/70s · 20% cooldown reduction · 3% mana\/s/)
      await press('[data-camp="crimson"]')
      await inspect('crimson')
      assert.equal(await p.locator('.campVs').evaluate(el=>el.getClientRects().length),1)
      assert.match(await p.textContent('.campInfo'),/181 XP · \+225 HP/)
      assert.match(await p.textContent('.campInfo'),/70s · 15–30% slow · 56 true damage\/s \(102 vs monsters\)/)
      await press('[data-camp="azure"]')
      assert.match(await p.textContent('.jungleRule'),/^Foes/)
      await press('[data-side="1"]')
      await inspect('enemy')
      assert.match(await p.textContent('.jungleRule'),/^You/)
      await press('[data-side="0"]')
      if(!touch)await p.focus('[data-camp][aria-pressed=true]')
      if(touch){
        await press('[data-site].bear.otherSide')
        await press('[data-start]')
      }else{
        await key('ArrowUp')
        await key('ArrowRight')
        await key('ArrowDown')
        // The last row can move to the action only when it is available.
        await p.evaluate(()=>game.player.moonUntil=game.time+1)
        await key('8')
        assert.ok(await p.isDisabled('[data-start]'))
        await key('ArrowDown')
        assert.deepEqual(errors,[])
        assert.ok(await p.locator('[data-camp]').nth(1).evaluate(b=>b===document.activeElement))
        await p.evaluate(()=>game.player.moonUntil=0)
        await key('8')
        await key('ArrowDown')
        assert.ok(await p.locator('[data-start]').evaluate(b=>b===document.activeElement))
        await key('ArrowUp')
        assert.ok(await p.locator('[data-camp="bear"]').evaluate(b=>b===document.activeElement))
        assert.equal(await p.getAttribute('[data-side="1"]','aria-pressed'),'true')
        assert.equal(await p.getAttribute('[data-camp="bear"]','aria-pressed'),'true')
        await key('Enter')
      }
      await p.waitForFunction(()=>!document.querySelector('dialog[open]'))
      assert.ok(await p.evaluate(()=>{
        const c=game.camps.find(c=>c.buff==='bear'&&c.side===1)
        return c.hp===3927&&game.camps.filter(c=>c.hp).length===1&&
          Math.abs(Math.hypot(game.player.x-c.x,game.player.y-c.y)-3.9)<.01
      }))
      if(touch)await press('#score')
      else await key('Tab')
      await press('[data-panel="2"]')
      if(touch)await press('[data-jungle]')
      else await key('j')
      await press('[data-camp="boar"]')
      await inspect('pack')
      assert.match(await p.textContent('.campInfo'),/2 monsters/)
      assert.match(await p.textContent('.campInfo'),/Quills at 460 ms · Big boar slows/)
      await press('[data-camp="lizard"]')
      assert.match(await p.textContent('.campInfo'),/Holds ground · Venom at 300 ms · 5–15% slow/)
      await inspect('venom')
      await press('[data-camp="cheetah"]')
      assert.match(await p.textContent('.campInfo'),/Swipe at 256 \/ 429 ms · Dodge sideways/)
      await inspect('swipe')
      if(touch)await press('[data-back]')
      else await key('Escape')
      await p.waitForSelector('.buff-report')
      await press('#resume')
      await p.evaluate(()=>{window.game=null})
      await p.reload()
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){window.game=this}
      })
      await press('#play')
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.player)
      await p.evaluate(()=>{
        const site=game.camps.find(c=>c.side===1&&c.buff==='azure').spawn
        Object.assign(game.player,{x:site.x,y:site.y})
        game.time=239.9
      })
      const badge='#buffs [data-effect="junglePenalty"]'
      await p.waitForSelector(badge)
      const cdp=touch&&browser.browserType().name()==='chromium'&&await p.context().newCDPSession(p)
      if(cdp){
        const {x,y,width,height}=await p.locator(badge).boundingBox()
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+height/2}]})
      }else await p.hover(badge)
      await p.waitForFunction(()=>{
        const el=document.querySelector('#effectInfo')
        return !el.hidden&&el.innerText.includes('Jungle Spirit')&&el.querySelector('img').naturalWidth
      })
      await capture('penalty')
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else await p.mouse.move(width/2,height/2)
      await p.evaluate(()=>game.time=240)
      await p.waitForSelector(badge,{state:'detached'})
      await p.evaluate(async()=>{
        const {purchase,indexOf}=await import('./equipment.js')
        game.time=720
        game.heroes[5].level=3
        Object.assign(game.player,{common:'smite',gold:1000})
        if(!purchase(game.player,indexOf(1523)))throw Error('Relentless Blade purchase failed')
      })
      await press('#score')
      await press('[data-panel="2"]')
      await press('[data-jungle]')
      await press('[data-camp="bear"]')
      await inspect('walk')
      assert.equal(await p.textContent('[data-camp="bear"] .campGold'),'86g')
      assert.match(await p.textContent('.campInfo'),/86 solo gold · 362.6 XP/)
      await p.evaluate(()=>{
        const bear=game.camps.find(c=>c.side===0&&c.buff==='bear')
        game.golem(bear,0)
        const a=game.heroes[1]
        Object.assign(a,bear.spawn)
        bear.aggro=a
        game.time+=.25
        window.bear=bear
        window.originBefore={x:game.player.x,y:game.player.y}
      })
      await p.waitForSelector('.campShare')
      assert.equal(await p.textContent('.campShare b'),'Out of range')
      await p.evaluate(()=>{Object.assign(game.player,bear.spawn);game.time+=.25})
      await p.waitForSelector('.campShare b:has-text("You get")')
      assert.equal(await p.textContent('.campShare b'),'You get 46g · 151.2 XP')
      assert.ok(await p.locator('.campShare').evaluate(el=>
        el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().bottom<=innerHeight))
      await capture('live-share')
      await p.evaluate(()=>{
        bear.aggro=null
        game.time+=.25
        Object.assign(game.heroes[1],game.heroes[1].spawn)
        Object.assign(game.player,originBefore)
      })
      await p.waitForSelector('.campShare',{state:'detached'})
      assert.match(await p.textContent('.campInfo'),/86 solo gold · 362.6 XP/)
      const line=p.locator('.campPath polyline').first()
      const path=await line.getAttribute('points')
      assert.ok(await p.evaluate(()=>{
        const {x,y}=game.player
        const origin=document.querySelector('.campPath circle')
        const route=document.querySelector('.campPath polyline').points
        const marker=document.querySelector('[data-site][aria-pressed=true]')
        const r=marker.getBoundingClientRect()
        return origin.classList.contains('nearCamp')&&Number(origin.getAttribute('cx'))===x&&Number(origin.getAttribute('cy'))===y&&
          route.length>=2&&route[0].x===Math.fround(x)&&route[0].y===Math.fround(y)&&
          marker.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
      }))
      const walk=await p.textContent('[data-start]')
      assert.match(walk,/^Walk · ~\d+s$/)
      assert.match(await p.getAttribute('[data-start]','aria-label'),/^Walk to allied Mountain Bear, about \d+ seconds/)
      await press('[data-side="1"]')
      assert.match(await p.getAttribute('[data-start]','aria-label'),/^Walk to enemy Mountain Bear/)
      assert.notEqual(await line.getAttribute('points'),path)
      await capture('away')
      // If the origin changes while pressing Walk, warn before taking
      // the direct fallback. Restore the normal range and origin after.
      assert.ok(await p.evaluate(()=>{
        const tower=game.defenses.find(d=>d.team===1&&d.kind==='tower')
        const {x,y}=game.player,range=tower.range,order=game.input.order
        tower.range=150
        Object.assign(game.player,game.player.spawn)
        const button=document.querySelector('[data-start]')
        button.click()
        const warned=button.closest('dialog')?.open&&game.input.order===order&&
          button.textContent.endsWith('Enemy range')&&button.getAttribute('aria-label').includes('enemy defense range')&&
          document.querySelector('.campPath').classList.contains('risk')
        Object.assign(game.player,{x,y})
        tower.range=range
        return warned
      }))
      await press('[data-side="0"]')
      assert.equal(await line.getAttribute('points'),path)
      assert.equal(await p.locator('.campPath.risk').count(),0)
      // A movement lock can start between the last update and the click.
      assert.ok(await p.locator('[data-start]').evaluate(button=>{
        game.order({x:50,y:50})
        const old=game.input.order
        game.player.moonUntil=game.time+1
        button.click()
        return old&&game.input.order===old&&button.disabled&&button.closest('dialog').open
      }))
      assert.equal(await p.locator('.campPath').isVisible(),false)
      await p.evaluate(()=>{
        game.time+=2
        Object.assign(game.player,game.camps.find(c=>c.side===0&&c.buff==='bear').spawn)
      })
      await p.waitForFunction(previous=>{
        const button=document.querySelector('[data-start]')
        return !button.disabled&&button.textContent!==previous&&button.textContent.startsWith('Walk · ~')
      },walk)
      await line.waitFor()
      assert.notEqual(await line.getAttribute('points'),path)
      await press('[data-start]')
      assert.ok(await p.evaluate(()=>{
        const site=game.camps.find(c=>c.side===0&&c.buff==='bear').spawn
        const {goal,attackMove,target}=game.input.order
        const distance=Math.hypot(goal.x-site.x,goal.y-site.y)
        return !game.practice&&!target&&!attackMove&&Math.abs(distance-(Math.min(3.5,Math.min(game.player.range,game.player.hero.range)-.2)))<1e-6&&
          !document.querySelector('dialog[open]')
      }))
      assert.deepEqual(errors,[])
      console.log(width,height,'Camp map, selection, drill, back and walk OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
