const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=[]
  page.setDefaultTimeout(15000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.time=120
        g.until=0
        g.settings.autoAttack=g.settings.autoBuy=false
        Object.assign(p,{x:50,y:50})
        window.advance=n=>frame(last+n*1000/30)
      }`)
    await route.fulfill({response,body})
  })
  const press=s=>touch?page.tap(s):page.click(s)
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Arthur")')
    await press('#commonPick')
    await press('[data-common=teleport]')
    await press('.confirm button')
    await page.waitForFunction(()=>!!window.advance)
    const send=touch&&await sendTouch(page)
    const point=async (selector,id=1)=>{
      const b=await page.locator(selector).boundingBox()
      return {id,x:b.x+b.width/2,y:b.y+b.height/2}
    }
    const at=t=>page.evaluate(t=>window.at=t,t)
    const step=(n=1)=>page.evaluate(n=>{
      advance(n)
      return {end:game.player.recall,x:game.player.x,status:document.querySelector('#status > span').textContent}
    },n)
    const down=async action=>{
      if(!touch)return page.keyboard.down(action==='move'?'d':'Space')
      const start=await point(action==='move'?'#stick':'#attack')
      await send('touchStart',start)
      if(action!=='move')return start
      const thumb={...start,x:start.x+32}
      await send('touchMove',thumb)
      await page.waitForFunction(()=>game.input.move.x>.9)
      return thumb
    }
    const up=action=>touch?send('touchEnd'):page.keyboard.up(action==='move'?'d':'Space')
    const recall=async thumb=>{
      if(!touch)return page.keyboard.press('f')
      const b=await point('#recall',2)
      await send('touchStart',...(thumb?[thumb,b]:[b]))
      await send('touchEnd',b)
    }
    await step()
    if(touch){
      // No paint between press and lift. The physical hold still consumes
      // the gesture before it can trigger a command or a compatibility click.
      for(const selector of ['#recall','#recovery']){
        const b=await point(selector)
        await page.evaluate(()=>game.player.hp=game.player.max/2)
        await at(0)
        await send('touchStart',b)
        await at(30)
        await send('touchEnd')
        assert.ok(await page.evaluate(()=>!game.player.recall&&!game.player.recoveryReady))
      }
    }
    for(const action of touch?['move','attack','precision']:['move','attack']){
      if(action==='precision')await page.evaluate(()=>Object.assign(game.settings,{preciseAttack:'precise',precisionCast:'tap'}))
      // A held command gets a release prompt. Lifting and retrying in
      // the same tick must supersede the old unsampled gesture.
      await at(.1)
      const thumb=await down(action)
      await at(.3)
      await recall(thumb)
      const blocked=await step(0)
      assert.equal(blocked.end,0,action)
      const key=action==='move'?touch?'the joystick':'WASD':'Attack'
      assert.equal(blocked.status,'Release '+key+' to recall')
      await at(.5)
      await up(action)
      await at(.7)
      await recall()
      const active=await step()
      assert.ok(active.end>0,action)
      assert.equal(active.x,blocked.x)
      assert.match(active.status,/^Recalling/)
      // The exact same input after the channel starts cancels normally.
      await at(.1)
      await down(action)
      await at(.4)
      await up(action)
      assert.equal((await step()).end,0,action)
    }
    // An unsuccessful start must never consume an unrelated step.
    await page.evaluate(()=>game.player.silence=game.time+.2)
    const from=await step(0)
    await down('move')
    await up('move')
    await recall()
    const moved=await step()
    assert.ok(!moved.end&&moved.x>from.x)
    await step(6)
    await recall()
    const current=await step()
    assert.ok(current.end)
    if(touch){
      const b=await point('#recall')
      await send('touchStart',b)
      await send('touchCancel')
      assert.equal((await step()).end,current.end)
      // Cancel and restart from the keyboard between two draws. An old
      // finger must not cancel the second channel with the same deadline.
      await at(0)
      await send('touchStart',b)
      await page.keyboard.press('f')
      assert.equal((await step(0)).end,0)
      await page.keyboard.press('f')
      const retry=await step(0)
      assert.ok(retry.end)
      await send('touchEnd')
      assert.equal((await step(0)).end,retry.end)
      await send('touchStart',b)
      await page.evaluate(()=>game.hurt(game.heroes[5],game.player,10))
      await send('touchEnd')
      assert.equal((await step()).end,0,'stale cancel restarted Recall')
    }else{
      await recall()
      assert.equal((await step()).end,0)
    }
    // A keyboard press or touch release can finish travel during catch-up.
    // This input was issued while Recall was unavailable at the origin.
    await page.evaluate(async()=>{
      const {beginTeleport}=await import('./portal.js')
      const u=game.player,tower=game.defenses.find(d=>d.team===u.team&&d.kind==='tower')
      if(!beginTeleport(game,u,tower,30))throw Error('Cannot start travel')
      u.teleport.end=game.time+1/30
    })
    await at(1.25)
    await recall()
    assert.ok(await page.evaluate(()=>game.player.teleportedAt===game.time&&!game.player.recall))
    await step(2)
    // Deliver Cancel just beyond the last channel tick without an intervening
    // render. The spell keeps its full cooldown and the portal its shared lock.
    for(const spell of [true,false]){
      await at(0)
      await page.evaluate(async spell=>{
        const {beginPortal}=await import('./portal.js')
        const g=game,p=g.player,v=g.defenses.find(d=>d.team===p.team&&d.kind==='tower')
        p.commonReady=0
        Object.assign(p,g.sprite.spawn)
        g.sprite.deadUntil=g.time+60
        Object.assign(g.portal,{owner:p,open:true})
        if(!(spell?g.useCommon(p,{destination:v}):beginPortal(g,p,v)))throw Error('Cannot cast')
        const channel=p.teleport||g.portal.channel
        channel.end=(Math.round(g.time*30)+1)/30
        p.teleportedAt=null
      },spell)
      await step(0)
      await at(1.25)
      if(touch)await press(spell?'#common':'#portal')
      else await page.keyboard.press(spell?'g':'p')
      assert.ok(await page.evaluate(spell=>{
        const g=game,p=g.player
        return p.teleportedAt===g.time&&!p.teleport&&!g.portal.channel&&
          (spell?p.commonDuration===75:g.portal.ready>g.time)&&document.querySelector('#portalMap').hidden
      },spell),spell?'late spell cancel':'late portal cancel')
      await step(2)
    }
    await at(0)
    await page.evaluate(()=>{
      const g=game,p=g.player
      p.commonReady=0
      if(!g.useCommon(p,{destination:g.defenses.find(d=>d.team===p.team&&d.kind==='base')}))
        throw Error('Cannot start travel')
    })
    const attack=await down('attack')
    assert.match((await step()).status,/^Teleport · Attack/)
    await recall(attack)
    assert.equal((await step(0)).status,'Release Attack to recall')
    await up('attack')
    assert.doesNotMatch((await step(0)).status,/Release Attack/)
    assert.deepEqual(errors,[])
    console.log(width,height,'Recall input order, held feedback, interruption and stale travel passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    for(const size of [[1280,720],[740,320],[320,568]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
