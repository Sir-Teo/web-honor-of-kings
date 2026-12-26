const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  const errors=[]
  page.setDefaultTimeout(18000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        g.settings.autoAttack=g.settings.autoBuy=g.settings.holdSkillInfo=false
        Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
        window.foe=Object.assign(g.heroes[5],{x:53,y:50,revealed:100})
        window.other=Object.assign(g.heroes[6],{x:52,y:50,revealed:100})
        const tick=g.tick.bind(g)
        g.tick=dt=>{
          if(window.sight?.length===0)Object.assign(foe,{revealed:0,hiddenUntil:100})
          if(window.sight?.length===1)Object.assign(foe,{revealed:100,hiddenUntil:0})
          tick(dt)
          if(window.sight?.length<2)sight.push(g.portraitVisible(foe))
        }
        window.advance=n=>frame(last+n*1000/tickRate)
      }`)
    await route.fulfill({response,body})
  })
  const press=s=>touch?page.tap(s):page.click(s)
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Daji")')
    await press('.confirm button')
    await page.waitForFunction(()=>!!window.advance)
    const first='#portraits button:first-child',second='#portraits button:nth-child(2)'
    const send=touch&&await sendTouch(page)
    const center=async (selector,id=1)=>{
      const b=await page.locator(selector).boundingBox()
      return {x:b.x+b.width/2,y:b.y+b.height/2,id}
    }
    const down=async point=>{
      if(touch)await send('touchStart',point)
      else{await page.mouse.move(point.x,point.y);await page.mouse.down()}
    }
    const up=()=>touch?send('touchEnd'):page.mouse.up()
    const reset=locked=>page.evaluate(locked=>{
      window.at=0
      game.lockHero(locked?foe:null)
      advance(1)
    },locked)
    const loseOnLift=async()=>{
      // Both visibility transitions fall in the release handler's
      // catch-up batch. No draw has a chance to hide the button.
      await page.evaluate(()=>{window.sight=[];window.at=2.25})
      await up()
      assert.deepEqual(await page.evaluate(()=>window.sight),[false,true])
      await page.evaluate(()=>{window.at=0;advance(4)})
    }
    for(const locked of [false,true]){
      await reset(locked)
      await down(await center(first))
      await loseOnLift()
      assert.ok(await page.evaluate(()=>!game.input.lock&&!game.input.bufferedAttack&&!game.player.lastStrike),
        'a returning portrait inherited a stale tap')
    }
    if(touch){
      await down(await center('.spell.s1'))
      await send('touchMove',await center(first))
      await page.waitForSelector('#skillWheel:visible')
      assert.ok(await page.evaluate(()=>{advance(0);return game.input.castTarget===foe}))
      await loseOnLift()
      assert.ok(await page.evaluate(()=>!game.player.cd[1]&&!game.input.order&&!game.input.bufferedSkill),
        'a returning portrait inherited a skill drag')
    }
    // Clearing a newer lock must not bring back an older held attack.
    await reset(touch)
    const pending=await center(second)
    await down(pending)
    if(touch){
      const unlock=await center(first,2)
      await send('touchStart',pending,unlock)
      await send('touchEnd',unlock)
    }else{
      await page.keyboard.press('l')
      assert.ok(await page.evaluate(()=>game.lockedHero()===foe))
      await page.evaluate(()=>{foe.x=85;advance(1);foe.x=53;advance(1)})
    }
    assert.ok(await page.evaluate(()=>!game.input.lock&&!game.input.bufferedAttack))
    await up()
    assert.ok(await page.evaluate(()=>!game.input.lock&&!game.input.bufferedAttack),
      'an older portrait press revived an attack after unlock')
    if(!touch){
      await reset(false)
      await down(await center(first))
      await page.keyboard.press('x')
      await up()
      assert.ok(await page.evaluate(()=>!game.input.lock&&!game.input.bufferedAttack),
        'Stop must cancel a pending portrait press even without a prior lock')
    }

    // Losing a different enemy and adding a new one must preserve a
    // valid second portrait and its position under a stationary press.
    await reset(true)
    const held=await center(second)
    await down(held)
    await page.evaluate(()=>{
      foe.x=85
      Object.assign(game.heroes[7],{x:54,y:50,revealed:100})
      advance(1)
    })
    assert.deepEqual(await center(second),held)
    assert.equal(await page.locator(first).evaluate(b=>b.style.getPropertyValue('--hp')),'')
    await up()
    assert.ok(await page.evaluate(()=>game.lockedHero()===other&&game.input.bufferedAttack?.target===other))

    // An old Unlock must not override the newer choice or fire a basic
    // at the first hero. Cycling with L alone never orders an attack.
    await page.evaluate(()=>foe.x=53)
    await reset(true)
    assert.equal(await page.getAttribute(first,'aria-pressed'),'true')
    const a=await center(first),b=await center(second,2)
    await down(a)
    if(touch){
      await send('touchStart',a,b)
      await send('touchEnd',b)
    }else await page.keyboard.press('l')
    assert.ok(await page.evaluate(()=>game.lockedHero()===other))
    await up()
    assert.ok(await page.evaluate(()=>game.lockedHero()===other))
    assert.equal(await page.evaluate(()=>game.input.bufferedAttack?.target===other),touch)
    assert.equal(await page.evaluate(()=>{advance(1);return game.player.lastStrike?.target===other}),touch)
    assert.deepEqual(errors,[])
    console.log(width,height,'portrait loss between draws, slot changes and stale Unlock passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    for(const size of [[740,320],[320,568],[1280,720]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
