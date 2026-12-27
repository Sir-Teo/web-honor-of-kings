// Deliver a final change of heading between two draws on either side
// of Cloudchaser's automatic release. Use the actual input handlers.
const assert=require('node:assert/strict')
const replay=require('./dash-replay.cjs')
replay({row:5,clip:'Spell2_2',effect:'spear'},async(page,touch,width)=>{
  const cdp=touch&&process.env.WEBKIT!=='1'&&await page.context().newCDPSession(page)
  const finger=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const center=async selector=>{
    const r=await page.locator(selector).boundingBox()
    return {x:r.x+r.width/2,y:r.y+r.height/2,id:1}
  }
  let start
  const point=dir=>touch?{...start,x:start.x+dir*30}:{x:width/2+dir*200,y:360}
  async function grouped(...samples){
    const [at,pos]=samples.at(-1)
    await page.evaluate(skill=>window.moveHistory={skill},samples)
    await move(pos,at)
    assert.ok(await page.evaluate(()=>!moveHistory.skill))
  }
  async function move(pos,at){
    await page.evaluate(at=>{
      window.at=at
      window.received=false
      window.addEventListener('pointermove',()=>window.received=true,{once:true,capture:true})
    },at)
    if(cdp)await finger('touchMove',pos)
    else await page.mouse.move(pos.x,pos.y)
    // Touch moves may be coalesced until the next browser frame.
    await page.waitForFunction(()=>window.received)
  }
  await page.evaluate(()=>{
    game.settings.autoAttack=game.settings.edgeCancel=false
    window.casts=[]
    const cast=game.cast.bind(game)
    game.cast=(...args)=>{
      const ok=cast(...args)
      if(args[0]===game.player)casts.push([game.time,args[1],ok,game.player.sweepDash?.to.x])
      return ok
    }
  })
  async function begin(delay=0,wait){
    const t=await page.evaluate(({delay,wait})=>{
      window.at=0
      for(let i=0;i<4;i++)drawAt(8/30)
      const p=game.player
      // Three ticks before the held skill can start charging.
      const ready=(Math.round(game.time*30)+3)/30
      p.cd[1]=wait==='cooldown'?ready:0
      p.silence=wait==='silence'?ready:0
      const mana=wait==='mana'?p.hero.cost[1]-2.5*p.maxMana*.005/30:1000
      Object.assign(p,{x:50,y:48,mana})
      game.settings.cancelDelay=delay
      casts.length=0
      drawAt(0)
      return wait?ready:game.time
    },{delay,wait})
    // WebKit uses a mouse for held drags and switches to the desktop
    // dock on the first press. Measure the visible socket on each hold.
    if(touch)start=await center('.spell.s1')
    if(!touch)await page.keyboard.down('e')
    else if(cdp)await finger('touchStart',start)
    else{await page.mouse.move(start.x,start.y);await page.mouse.down()}
    await move(point(-1),.25)
    if(wait){
      const early=await page.evaluate(()=>{drawAt(2/30);return game.player.chargingAt})
      assert.ok(early==null,wait)
    }
    const preview=await page.evaluate(wait=>{
      // Recovery ends on the first tick of this batch. The charge
      // deadline must be 90 ticks from that step even in a slow frame.
      for(let i=0;i<10;i++)drawAt(8/30)
      if(wait)drawAt(1/30)
      return [game.player.chargingAt,game.input.preview?.x]
    },wait)
    assert.equal(preview[0],t)
    assert.ok(preview[1]<-.99)
    return t
  }
  async function finish(t,dir){
    await page.evaluate(()=>{drawAt(4/30);window.at=0})
    if(!touch)await page.keyboard.up('e')
    else if(cdp)await finger('touchEnd')
    else await page.mouse.up()
    const [casts,charging,cd]=await page.evaluate(()=>[window.casts,game.player.chargingAt,game.player.cd[1]])
    assert.equal(charging,null)
    if(!dir){
      assert.deepEqual(casts,[])
      assert.equal(cd,0)
      return
    }
    assert.equal(casts.length,1)
    assert.ok(Math.abs(casts[0][0]-t-3)<1e-7)
    assert.deepEqual(casts[0].slice(1,3),[1,true])
    assert.ok(Math.abs(casts[0][3]-(50+5*dir))<1e-5,JSON.stringify(casts))
  }
  for(const wait of ['cooldown','mana','silence']){
    const t=await begin(0,wait)
    await page.evaluate(()=>drawAt(8/30))
    await finish(t,-1)
  }
  // Leave two ticks before automatic release. The last draw and the
  // next one are identical, only the time of the pointer move differs.
  for(const [at,dir] of [[1.5,1],[2,-1],[2.5,-1]]){
    const t=await begin()
    await page.evaluate(()=>drawAt(8/30))
    await move(point(1),at)
    await finish(t,dir)
  }
  // A slow frame can leave two ticks pending even though the displayed
  // game clock is still one tick short of release. Count that debt once.
  const stalled=await begin()
  const drawn=await page.evaluate(()=>{drawAt(1/30);drawAt(10/30);return game.time})
  assert.ok(Math.abs(drawn-stalled-89/30)<1e-7)
  await move(point(1),0)
  await finish(stalled,-1)
  if(!touch){
    // Entering the HUD clears the cursor on pointerleave, before the
    // first pointermove over the new target. Preserve the field heading.
    const field=await begin()
    await page.evaluate(()=>drawAt(8/30))
    await move(await center('#pause'),2.5)
    await finish(field,-1)
    for(const [key,at] of [['Escape',1.5],['Escape',2.5],['right',2.5]]){
      const t=await begin()
      await page.evaluate(at=>{drawAt(8/30);window.at=at},at)
      if(key==='right'){
        await page.mouse.down({button:'right'})
        await page.mouse.up({button:'right'})
      }else await page.keyboard.press(key)
      assert.equal(await page.locator('dialog[open]').count(),0)
      await finish(t,at>2?-1:0)
    }
  }else{
    const t=await begin(200,'mana')
    await move(await center('#cancelCast'),1)
    await page.evaluate(()=>drawAt(8/30))
    await move(point(1),2.5)
    await finish(t,0)
    const next=await begin()
    await page.evaluate(()=>drawAt(8/30))
    await move(await center('#cancelCast'),2.5)
    await finish(next,-1)
    if(cdp){
      // The last move before the deadline wins even if the browser
      // delivers it with a later reversal after the dash was due.
      for(const [at,dir] of [[1.5,1],[2,-1]]){
        const t=await begin()
        await page.evaluate(()=>drawAt(8/30))
        await grouped([at,point(1)],[2.5,start])
        await finish(t,dir)
      }
      // A full 200 ms inside Cancel counts, even in one dispatch.
      const canceled=await begin(200)
      await page.evaluate(()=>drawAt(3/30))
      await grouped([.9,await center('#cancelCast')],[7.5,point(1)])
      await finish(canceled,0)
      // Leaving the outer ring for one sample breaks a continuous hold.
      await page.evaluate(()=>game.settings.edgeCancel=true)
      const interrupted=await begin(200)
      const outside={...start,x:start.x-150}
      await move(outside,1)
      await grouped([4,point(1)],[5,outside],[6,{...outside,x:outside.x+3}])
      await page.evaluate(()=>{drawAt(8/30);game.settings.edgeCancel=false})
      await finish(interrupted,-1)
      // Return the skill thumb to the tap buffer. Turn the stick and
      // lift it after the deadline, before the browser paints again.
      const t=await begin()
      await move(start,.25)
      await page.evaluate(()=>{game.settings.dashAim='move';drawAt(8/30);window.at=.5})
      const stick={...await center('#stick'),id:2}
      await finger('touchStart',start,stick)
      await finger('touchMove',start,{...stick,x:stick.x-32})
      await page.waitForFunction(()=>game.input.move.x<-.99)
      await page.evaluate(()=>window.at=2.5)
      const right={...stick,x:stick.x+32}
      await finger('touchMove',start,right)
      await page.waitForFunction(()=>game.input.move.x>.99)
      await finger('touchEnd',right)
      const result=await page.evaluate(()=>{
        drawAt(4/30)
        return [casts,game.player.sweepDash?.dir.x]
      })
      assert.equal(result[0].length,1)
      assert.ok(Math.abs(result[0][0][0]-t-3)<1e-7)
      assert.ok(result[1]<-.99,JSON.stringify(result))
      await finger('touchEnd')
    }
  }
}).catch(e=>{console.error(e);process.exitCode=1})
