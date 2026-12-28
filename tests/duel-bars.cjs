const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>{
      let seed=83
      Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    })
    await p.route('**/health.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('const y=b.compact?.y??b.y',
        '$&;if(u.hero)(window.plates??=new Map()).set(u,b)')
      await route.fulfill({response,body})
    })
    // A software WebGL draw can take longer than the bar tap deadline.
    // Let it finish before sending a real tap, then render its result.
    if(webgl)await p.route('**/battle.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
        window.drawDuel=()=>frame(performance.now())
        if(!window.stepDuel)raf=requestAnimationFrame(frame)
      `)
      await route.fulfill({response,body})
    })
    const draw=async()=>{
      if(!webgl)return
      await p.evaluate(()=>drawDuel())
      await p.screenshot() // Wait for the compositor before the next tap.
    }
    const tap=async(x,y)=>{
      await p.touchscreen.tap(x,y)
      await draw()
    }
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Hou Yi")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      Match.prototype.tick=function(){
        if(window.g)return
        window.g=this
        g.time=60
        Object.assign(g.settings,{tapHealthBars:true,portraits:false,autoAttack:false})
        Object.assign(g.player,{x:50,y:50})
        window.foe=g.heroes[5]
        Object.assign(foe,{x:54,y:50,hp:foe.max*.08,exposed:90})
      }
    })
    await p.tap('.confirm button')
    await p.waitForFunction(()=>window.foe&&window.plates&&plates.has(foe))
    await p.waitForSelector('.loading',{state:'detached'})
    await p.waitForFunction(()=>plates.get(foe)?.rightLevel)
    assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
    if(webgl)await p.evaluate(()=>{
      window.stepDuel=true
      return new Promise(resolve=>requestAnimationFrame(resolve))
    })
    await draw()
    const pos=await p.evaluate(()=>{
      const {y,rightLevel,bounds}=plates.get(foe)
      return {y,rightLevel,bounds,player:plates.get(g.player).bounds}
    })
    assert.ok(pos.rightLevel&&pos.bounds.left>pos.player.right)
    const {left,k}=pos.rightLevel
    const badge=()=>tap(left+212*k,pos.y+13*k)
    await badge()
    await p.waitForFunction(()=>g.lockedHero()===foe)
    await p.waitForFunction(()=>plates.get(foe).selection)
    assert.deepEqual(await p.evaluate(()=>plates.get(foe).rightLevel),pos.rightLevel)
    await badge()
    await p.waitForFunction(()=>!g.lockedHero())
    const save=async name=>{
      if(process.env.CAPTURE)await p.screenshot({path:'.work/duel-'+name+'.png'})
    }
    // A lone Reflect wearer beside the player needs both the low
    // end of the HP strip and the level dial clear of our resources.
    await p.evaluate(()=>{Object.assign(foe,{counterUntil:g.time+3,counterSeenAt:g.time})})
    await draw()
    await p.waitForFunction(()=>plates.get(foe)?.compact?.status)
    const statusRow=()=>p.evaluate(()=>{
      const {compact,x,bounds}=plates.get(foe)
      const start=Math.round(x-93*compact.k)
      if(bounds.bottom>=plates.get(g.player).bounds.top)throw Error('Reflect overlaps player')
      return {level:[start-26*compact.k,compact.y+12*compact.k],hp:[start+2,compact.y+2]}
    })
    const exposed=await statusRow()
    await save('single-reflect')
    for(const [first,second] of [['level','hp'],['hp','level']]){
      await tap(...exposed[first])
      await p.waitForFunction(()=>g.lockedHero()===foe&&plates.get(foe).barLock)
      assert.deepEqual(await statusRow(),exposed)
      await save('single-reflect-lock')
      await tap(...exposed[second])
      await p.waitForFunction(()=>!g.lockedHero()&&!plates.get(foe).barLock)
      assert.deepEqual(await statusRow(),exposed)
    }
    await p.evaluate(()=>{foe.counterUntil=g.time})
    await draw()
    await p.waitForFunction(()=>plates.get(foe)?.rightLevel)
    assert.deepEqual(await p.evaluate(()=>plates.get(foe).rightLevel),pos.rightLevel)
    console.log('Reflect level and low HP taps stay clear beside the player')
    // Bring the nearly defeated target directly under the player.
    // The tap target must move with its compact bar and stay put when locked.
    await p.evaluate(()=>{foe.x=51.4})
    await draw()
    await p.waitForFunction(()=>plates.get(foe)?.compact)
    const target=await p.evaluate(()=>{
      const {x,compact,bounds}=plates.get(foe)
      return {x,compact,bounds,player:plates.get(g.player).bounds}
    })
    assert.ok(target.bounds.bottom<target.player.top)
    await save('near')
    const pick=()=>tap(target.x,target.compact.y+3)
    await pick()
    await p.waitForFunction(()=>g.lockedHero()===foe&&plates.get(foe).barLock)
    assert.deepEqual(await p.evaluate(()=>plates.get(foe).compact),target.compact)
    await save('locked')
    await pick()
    await p.waitForFunction(()=>!g.lockedHero())
    // A Recall adds a five-pixel progress meter below the resource
    // strip. Keep its whole track visible through both taps.
    await p.evaluate(()=>{foe.recall=g.time+3.5})
    await draw()
    await p.waitForFunction(()=>plates.get(foe).recallEnemy)
    const recall=()=>p.evaluate(()=>{
      const {x,compact,bounds}=plates.get(foe)
      if(!compact||compact.y+32*compact.k+5>bounds.bottom||
        bounds.bottom>plates.get(g.player).bounds.top)throw Error('Recall overlap')
      return {x,y:compact.y}
    })
    const meter=await recall()
    await save('recall')
    const lock=()=>tap(meter.x,meter.y+3)
    await lock()
    await p.waitForFunction(()=>g.lockedHero()===foe&&plates.get(foe).barLock)
    assert.deepEqual(await recall(),meter)
    await save('recall-lock')
    await lock()
    await p.waitForFunction(()=>!g.lockedHero())
    assert.deepEqual(await recall(),meter)
    await p.evaluate(()=>{foe.recall=0;foe.x=56.5})
    await draw()
    await p.waitForFunction(()=>!plates.get(foe).compact&&!plates.get(foe).rightLevel)
    // The right edge of the HP strip is directly behind the first
    // enemy portrait. Keep the button fixed and move the strip clear.
    await p.evaluate(()=>{
      Object.assign(foe,{x:58.5,y:51,hp:foe.max*.9})
      g.settings.portraits=true
    })
    await draw()
    const portrait=p.locator('#portraits button:visible').first()
    await portrait.waitFor()
    await draw()
    await p.waitForFunction(()=>plates.get(foe).compact)
    const check=()=>p.evaluate(()=>{
      const {compact,x,bounds}=plates.get(foe)
      const button=document.querySelector('#portraits button:not([hidden])')
      const r=button.getBoundingClientRect()
      const left=Math.round(x-93*compact.k)
      for(let n=0;n<186;n++){
        if(document.elementFromPoint(left+n*compact.k,compact.y+3).id!=='overlay')
          throw Error('Covered HP at '+n)
      }
      return {x,compact,bounds,right:r.left}
    })
    const clear=await check(),button=await portrait.boundingBox()
    assert.ok(clear.bounds.right<=clear.right)
    await save('portrait')
    const edge=()=>tap(clear.x+26,clear.compact.y+3)
    await edge()
    await p.waitForFunction(()=>g.lockedHero()===foe&&plates.get(foe).barLock)
    assert.deepEqual(await check(),clear)
    await save('portrait-lock')
    await edge()
    await p.waitForFunction(()=>!g.lockedHero())
    assert.deepEqual(await portrait.boundingBox(),button)
    await tap(button.x+button.width/2,button.y+button.height/2)
    await p.waitForFunction(()=>g.lockedHero()===foe&&g.input.lock.source==='portrait')
    assert.deepEqual(await check(),clear)
    await p.evaluate(()=>{g.lockTarget(null);g.settings.portraits=false})
    await draw()
    await p.waitForFunction(()=>!plates.get(foe).compact)
    // Both strips lose HP pixels to the player in a close fight.
    // Tapping the badge or the fill should use the painted row.
    await p.evaluate(()=>{
      window.other=g.heroes[6]
      Object.assign(foe,{x:52.7,y:50,hp:foe.max})
      Object.assign(other,{x:47.8,y:50,hp:other.max*.9,exposed:90})
    })
    await draw()
    await p.waitForFunction(()=>plates.get(foe)?.compact&&plates.get(other)?.compact)
    const pair=()=>p.evaluate(()=>[other,foe].map(e=>{
      const {compact,x,bounds}=plates.get(e)
      if(bounds.bottom>plates.get(g.player).bounds.top)throw Error('Player overlap')
      return {x,y:compact.y}
    }))
    const positions=await pair()
    assert.ok(positions[1].x-positions[0].x>=82)
    await save('pair')
    for(const [i,{x,y}] of positions.entries()){
      const pick=()=>tap(i?x-38:x,y+3)
      await pick()
      await p.waitForFunction(i=>g.lockedHero()===(i?foe:other),i)
      assert.deepEqual(await pair(),positions)
      await save('pair-lock-'+i)
      await pick()
      await p.waitForFunction(()=>!g.lockedHero())
      assert.deepEqual(await pair(),positions)
    }
    console.log("Enemy HP, badge, portrait and second-tap release passed at 320 × 568")
    // Rotate into the narrow gap between the team strip and an opening
    // Reflect badge. All three lock sources must use the same bar.
    await p.setViewportSize({width:568,height:320})
    const name=await p.evaluate(()=>{
      g.settings.portraits=true
      g.player.next=g.time+2
      g.player.multi=g.time+4
      Object.assign(foe,{x:52,y:50,hp:foe.max*.7})
      Object.assign(other,{x:52,y:54.2,counterUntil:g.time+3,counterSeenAt:g.time})
      return foe.hero.name
    })
    await draw()
    const face=p.getByRole('button',{name:'Lock '+name,exact:true})
    await face.waitFor()
    await draw()
    await p.waitForFunction(()=>plates.get(foe)?.compact?.caption)
    const inline=()=>p.evaluate(()=>{
      const {x,compact,bounds}=plates.get(foe)
      for(const e of [g.player,other]){
        const b=plates.get(e).bounds
        if(b.left<bounds.right&&b.right>bounds.left&&b.top<bounds.bottom&&b.bottom>bounds.top)
          throw Error('Side caption overlap')
      }
      return {x,compact}
    })
    const initial=await inline()
    const {x,compact:{k:scale,y}}=initial
    const hp=()=>tap(x,y+2)
    const level=()=>tap(Math.round(x-93*scale)-26*scale,y+12*scale)
    const rect=await face.boundingBox()
    await tap(rect.x+rect.width/2,rect.y+rect.height/2)
    await p.waitForFunction(()=>g.input.lock?.source==='portrait'&&plates.get(foe).selection)
    assert.deepEqual(await inline(),initial)
    await save('side-caption')
    await hp()
    await p.waitForFunction(()=>!g.lockedHero()&&!plates.get(foe).selection)
    assert.deepEqual(await inline(),initial)
    await level()
    await p.waitForFunction(()=>g.input.lock?.source==='bar'&&plates.get(foe).selection)
    assert.deepEqual(await inline(),initial)
    await hp()
    await p.waitForFunction(()=>!g.lockedHero())
    await p.evaluate(()=>g.lockTarget(foe))
    await draw()
    await p.waitForFunction(()=>g.input.lock?.source==='precise'&&plates.get(foe).selection)
    assert.deepEqual(await inline(),initial)
    await level()
    await p.waitForFunction(()=>!g.lockedHero())
    console.log('Portrait, HP, level and precision locks keep the side caption clear at 568 × 320')
    // Back in portrait, the usual right-side dial would sit under
    // the portrait itself. A nearby Reflect badge opens below it.
    await p.setViewportSize({width:320,height:568})
    await p.evaluate(()=>{
      Object.assign(foe,{x:55,y:50})
      Object.assign(other,{x:52.8,y:55.75})
    })
    await draw()
    await face.waitFor()
    await draw()
    await p.waitForFunction(()=>plates.get(foe)?.rightLevel&&plates.get(other)?.sideStatus)
    const placement=()=>p.evaluate(()=>{
      const {rightLevel,y}=plates.get(foe)
      const {sideStatus}=plates.get(other)
      return {rightLevel,y,sideStatus}
    })
    const layout=await placement()
    const inset=layout.rightLevel
    const buttonBounds=await face.boundingBox()
    assert.ok(inset.left+242*inset.k<=buttonBounds.x)
    const dial=()=>tap(inset.left+212*inset.k,Math.round(layout.y)+12*inset.k)
    await dial()
    await p.waitForFunction(()=>g.lockedHero()===foe&&g.input.lock?.source==='bar'&&plates.get(foe).selection)
    assert.deepEqual(await placement(),layout)
    await save('portrait-dial')
    await dial()
    await p.waitForFunction(()=>!g.lockedHero()&&!plates.get(foe).selection)
    assert.deepEqual(await placement(),layout)
    console.log('Inset level badge locks and unlocks beside the portrait and Reflect timer')
    // A single Reflect icon can sit directly behind the other HP bar.
    // Both lock and release still belong to the original tap centers.
    await p.evaluate(()=>{
      Object.assign(foe,{x:56,y:50})
      Object.assign(other,{x:56,y:52.5})
    })
    await draw()
    await p.waitForFunction(()=>plates.get(other)?.statusDrop>0)
    const stacked=()=>p.evaluate(()=>{
      const b=plates.get(other)
      return {icon:b.sideStatus,drop:b.statusDrop,rows:[foe,other].map(e=>{
        const {x,y}=plates.get(e)
        return [x,Math.round(y)+3]
      })}
    })
    const initialStack=await stacked()
    await save('stack-reflect')
    for(const [i,row] of initialStack.rows.entries()){
      await tap(...row)
      await p.waitForFunction(i=>g.lockedHero()===(i?other:foe),i)
      assert.deepEqual(await stacked(),initialStack)
      if(i){
        await p.evaluate(()=>other.counterUntil=g.time)
        await draw()
        await p.waitForFunction(()=>!plates.get(other).sideStatus)
        assert.deepEqual((await stacked()).rows,initialStack.rows)
      }
      await tap(...row)
      await p.waitForFunction(()=>!g.lockedHero())
    }
    console.log('Stacked taps stay put through Reflect expiry')
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
