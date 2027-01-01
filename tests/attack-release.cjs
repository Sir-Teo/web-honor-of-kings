// A real attack press, with a deterministic render clock. Sample each side
// of the release and recovery boundaries, including between 100 ms HUD draws.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hero,speed] of [
      [1280,720,'Wang Zhaojun',0],[1280,720,'Luban No.7',0],[844,390,'Luban No.7',200],[390,844,'Luban No.7',0],[320,568,'Wang Zhaojun',200]
    ]){
      const touch=width<1000
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      page.setDefaultTimeout(12000)
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(width===320)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await page.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            g.settings.autoAttack=false
            Object.assign(g.player,{x:50,y:50,hits:g.player.hero.id===112?3:1})
            g.player.bonus.speed=${speed}
            window.foe=Object.assign(g.heroes[5],{x:56,y:50,revealed:100})
            g.lockHero(foe)
            window.advance=n=>frame(last+n*1000/30)
          }`)
        await route.fulfill({response,body})
      })
      const press=s=>touch?page.tap(s):page.click(s)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("'+hero+'")')
      await press('.confirm button')
      await page.waitForSelector('#score time')
      const attack=()=>touch?press('#attack'):page.keyboard.press('Space')
      const step=n=>page.evaluate(n=>{
        advance(n)
        const b=document.querySelector('#attack'),u=game.player
        // A grenade also holds Attack for 300 ms after the basic ring ends.
        const grenade=window.grenadeStart!=null&&game.time+1e-8<window.grenadeStart+.3
        const due=grenade?window.grenadeStart+.3:u.next
        const start=grenade?window.grenadeStart:u.attackAt
        const recharging=due>game.time+1e-8
        if(b.classList.contains('recharging')!==recharging)throw Error('Stale attack ring at '+game.time)
        const progress=b.style.getPropertyValue('--progress')
        const expected=100*(game.time-start)/(due-start)
        if(recharging?!(Math.abs(parseFloat(progress)-expected)<.01):!!progress)
          throw Error('Incorrect attack ring at '+game.time+' '+progress+' / '+expected)
        return {hot:b.classList.contains('empowered'),name:b.getAttribute('aria-label'),
          effects:document.querySelector('#buffs').textContent,
          left:Math.ceil((u.next-game.time-1e-8)*30),hits:u.hits,
          released:game.shots.some(s=>s.u===u&&!s.launch)}
      },n)
      const waitForNext=async state=>{
        while(state.left>1)state=await step(Math.min(6,state.left-1))
        assert.equal(state.left,1)
        await step(1)
      }
      const luban=hero==='Luban No.7',before=luban?3:1
      const ready=luban?'Suppressive Fire':'Icicles ready'
      await step(2)
      await attack()
      const start=await step(1)
      assert.equal(start.hits,before)
      assert.equal(start.hot,false)
      await page.evaluate(()=>{foe.revealed=0;foe.hiddenUntil=game.time+.3})
      const interrupted=await step(1)
      assert.equal(interrupted.hits,before)
      assert.equal(interrupted.hot,false)
      assert.ok(!interrupted.effects.includes(ready))
      await waitForNext(interrupted)
      await page.evaluate(()=>{foe.revealed=100;game.lockHero(foe)})
      await attack()
      let state=await step(1)
      for(let i=0;i<8&&!state.released;i++){
        assert.equal(state.hits,before)
        assert.equal(state.hot,false)
        assert.ok(!state.effects.includes(ready))
        state=await step(1)
      }
      assert.equal(state.released,true)
      assert.equal(state.hits,before+1)
      assert.equal(state.hot,true)
      assert.equal(state.name,'Attack · '+(luban?ready:'Three icicles'))
      assert.ok(state.effects.includes(ready),state.effects)
      assert.equal(await page.evaluate(()=>{
        const observer=new MutationObserver(()=>{})
        observer.observe(document.querySelector('#attack'),{attributes:true,childList:true,subtree:true})
        advance(0)
        const count=observer.takeRecords().length
        observer.disconnect()
        return count
      }),0)
      await waitForNext(state)
      await attack()
      const used=await step(1)
      assert.equal(used.hot,false)
      assert.equal(used.name,'Attack')
      assert.equal(used.hits,luban?0:3)
      if(luban){
        const timer=()=>page.getAttribute('[data-effect="barrage"]','data-timer')
        assert.equal(await timer(),'')
        const hint=()=>page.getAttribute('#attack','aria-description')
        assert.match(await hint(),/Suppressive Fire · 3 rounds remaining/)
        const first=await step(3)
        assert.match(await hint(),/Suppressive Fire · 2 rounds remaining/)
        if(process.env.CAPTURE)await page.screenshot({path:'.work/luban-rounds-'+width+'-'+(process.env.WEBKIT||0)+'.jpg'})
        await waitForNext(first)
        assert.doesNotMatch(await hint()||'',/rounds? remaining/)
        assert.ok(await page.evaluate(()=>{
          game.player.ranks[0]=1
          window.grenadeStart=game.time
          return game.cast(game.player,0,{x:-1,y:0})
        }))
        assert.ok((await step(1)).hot)
        assert.equal(await timer(),'5s')
        // Four seconds after the cast, the charge still has exactly 1s.
        for(let i=0;i<19;i++)await step(6)
        const final=await step(5)
        assert.equal(await timer(),'1s')
        assert.ok(final.effects.includes('Suppressive Fire · 1s'))
        if(process.env.CAPTURE)await page.screenshot({path:'.work/luban-timer-'+width+'-'+(process.env.WEBKIT||0)+'.jpg'})
        for(let i=0;i<4;i++)await step(6)
        assert.ok((await step(5)).hot)
        const expired=await step(1)
        assert.equal(expired.hot,false)
        assert.equal(expired.name,'Attack')
        assert.ok(expired.effects.includes('Barrage 0/4'))
        assert.equal(await timer(),'')
      }
      if(!luban){
        const timer=()=>page.getAttribute('[data-effect="heart"]','data-timer')
        assert.equal(await timer(),'')
        await waitForNext(used)
        // Prime a fresh volley on two real releases and leave it unused.
        for(let i=0;i<2;i++){
          await attack()
          await step(1)
          const shot=await step(6)
          assert.equal(await timer(),'5s')
          assert.equal(shot.hot,i===1)
          if(!i)await waitForNext(shot)
        }
        const remaining=await page.evaluate(()=>Math.round((game.player.icicleUntil-game.time)*30))
        for(let i=remaining-1;i>0;i-=6)await step(Math.min(6,i))
        assert.equal(await timer(),'1s')
        assert.ok((await step(0)).effects.includes('Icicles ready · 1s'))
        if(process.env.CAPTURE)await page.screenshot({path:'.work/icicles-timer-'+width+'-'+(process.env.WEBKIT||0)+'.jpg'})
        const expired=await step(1)
        assert.equal(expired.hits,0)
        assert.equal(expired.hot,false)
        assert.equal(expired.name,'Attack')
        assert.equal(await timer(),'')
        assert.ok(!expired.effects.includes('Icicles ready'))
      }
      // Hold the stick away from a locked enemy, then tap at the edge
      // of range. Luban must release his opening round before moving on.
      const send=touch&&await require('./send-touch.cjs')(page)
      const center=async(selector,id)=>{
        const b=await page.locator(selector).boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id}
      }
      let left
      if(touch){
        const stick=await center('#stick',1)
        await send('touchStart',stick)
        left={...stick,x:stick.x-32}
        await send('touchMove',left)
      }else await page.keyboard.down('a')
      await step(1)
      const retreat=await page.evaluate(luban=>{
        const u=game.player
        if(game.input.move.x>=0)throw Error('Missing movement')
        if(luban)u.barrage=true
        Object.assign(foe,{x:u.x+game.attackReach()-.01,y:u.y,revealed:100})
        game.lockHero(foe)
        return {x:u.x,hp:foe.hp}
      },luban)
      if(touch){
        const button=await center('#attack',2)
        await send('touchStart',left,button)
        await send('touchEnd',button)
      }else await attack()
      await step(1)
      assert.ok(await page.evaluate(x=>game.player.x===x&&game.player.lastStrike?.target===foe&&
        game.player.attackAt===game.time,retreat.x))
      for(let i=0;i<4;i++)await step(5)
      assert.ok(await page.evaluate(({x,hp})=>game.player.x<x&&foe.hp<hp,retreat))
      if(touch)await send('touchEnd')
      else await page.keyboard.up('a')
      assert.deepEqual(errors,[])
      console.log(width,height,hero,'interrupted attack, release, empowerment, stable HUD, recovery and retreat passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
