const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:2})
  await page.addInitScript(()=>{
    let seed=83
    Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  })
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(12000)
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.draw){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.draw=()=>frame(last)
        window.skip=()=>frame(last+2100/tickRate)
        g.settings.holdSkillInfo=false
        g.time=180
        window.hero=g.heroes[5]
        window.boss=g.bosses[0]
        window.reset=()=>{
          Object.assign(p,{x:50,y:50,commonReady:0,smiteSpeed:0,primalUntil:200})
          Object.assign(boss,{x:45,y:50,hp:5000,invulnerable:0,returning:false})
          Object.assign(hero,{x:54,y:50,hp:3000,shield:0,hiddenUntil:0,revealed:300,smiteSlow:0,invulnerable:0})
          draw()
        }
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  const press=selector=>touch?page.tap(selector):page.click(selector)
  await press('#play')
  await press('.roster button:has-text("Wukong")')
  await press('.confirm button')
  await page.waitForFunction(()=>!!window.draw)
  await page.evaluate(async()=>{
    const {purchase,indexOf}=await import('./equipment.js')
    if(!purchase(game.player,indexOf(1511)))throw Error('Hunting Knife unavailable')
    reset()
  })
  const session=touch&&await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  // A deliberate boss lock must agree with both the HUD and a stationary
  // tap, even if a nearer golem would normally take the full damage.
  const locked=await page.evaluate(()=>{
    const near=game.camps[0],button=document.querySelector('#common')
    Object.assign(near,{x:51,y:50,hp:near.max})
    draw()
    const normal=button.dataset.damage
    game.lockTarget(boss)
    draw()
    return [normal,button.dataset.damage,button.dataset.smiteTarget]
  })
  assert.deepEqual(locked,['1600 damage','640 damage','Locked · Overlord'])
  await press('#common')
  assert.ok(await page.evaluate(()=>{
    const near=game.camps[0],hit=boss.hp===4360&&near.hp===near.max
    game.lockTarget(null)
    Object.assign(near,near.spawn,{hp:0})
    return hit
  }),'tap follows the locked objective instead of the nearest camp')
  // A stationary hold can update its priority on every paint. A lift
  // between paints must still agree with the last visible sword.
  // Expected boss HP, hero HP, camp damage and cooldown deadline.
  const taps={
    nearer:    [4360,3000,   0,210],
    gone:      [   0,3000,   0,  0],
    respawn:   [5000,3000,   0,  0],
    refresh:   [5000,3000,1600,210],
    quick:     [   0,2800,   0,210],
    flick:     [5000,2800,   0,210],
    stun:      [4360,3000,   0,210],
    immune:    [5000,3000,   0,  0],
    hidden:    [5000,3000,   0,  0],
    transient: [5000,3000,   0,  0],
    hero:      [5000,2800,   0,210]
  }
  for(const [change,expected] of Object.entries(taps)){
    const onHero=change==='hero'||change==='hidden'
    await page.evaluate(onHero=>{
      reset()
      if(onHero){boss.x=40;draw()}
    },onHero)
    const button=page.locator('#common')
    const {down,move,up}=await skillGesture(page,button,touch)
    await down()
    if(change!=='quick'){
      await page.evaluate(()=>draw())
      assert.match(await button.getAttribute('data-damage'),onHero?/^200 damage/:/^640 damage$/,change)
      if(process.env.CAPTURE&&change==='nearer')await page.screenshot({path:'.work/smite-tap-'+width+'.png'})
    }
    await page.evaluate(change=>{
      const near=game.camps[0]
      if(change==='gone'||change==='quick')boss.hp=0
      else if(change==='respawn')boss.life++
      else if(change==='immune')boss.invulnerable=200
      else if(change==='hero'||change==='hidden'){
        if(change==='hidden')Object.assign(hero,{revealed:0,hiddenUntil:200})
        boss.x=45
      }
      else if(change==='transient'){
        // Two ticks on pointerup, without another preview.
        window.at=2.1
        window.tick=game.tick
        window.steps=0
        game.tick=()=>boss.x=++steps===1?40:45
      }else{
        Object.assign(near,{x:51,y:50,hp:near.max})
        if(change==='refresh')draw()
        if(change==='stun'){
          game.player.stun=200
          draw()
          game.player.stun=0
        }
      }
    },change)
    if(change==='refresh')assert.equal(await button.getAttribute('data-damage'),'1600 damage')
    if(change==='stun')assert.equal(await button.getAttribute('data-damage'),null)
    if(change==='flick')await move(44)
    await up()
    const actual=await page.evaluate(change=>{
      const near=game.camps[0]
      const damage=near.hp?near.max-near.hp:0
      Object.assign(near,near.spawn,{hp:0})
      if(change==='transient'){
        if(steps!==2)throw Error('Expected two release ticks, got '+steps)
        window.at=0
        skip() // Align the render clock with the lift before the next case.
        game.tick=window.tick
      }
      return [boss.hp,hero.hp,damage,game.player.commonReady]
    },change)
    assert.deepEqual(actual,expected,width+' tap '+change)
  }
  // Hold the simulation clock between the last painted target and the input event.
  const cases=['cross','loss','life','range','immune','refresh','turn','hero','hidden',
    'lostMark','recoverMark','immuneMark','newAim']
  if(touch)cases.push('center','flick','cancel')
  cases.push('transientMark','stunMark','silenceMark','resume','sold')
  for(const change of cases){
    await page.evaluate(()=>reset())
    const b=await page.locator('#common').boundingBox()
    const down={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
    const left={...down,x:down.x-44},right={...down,x:down.x+44}
    const aimedHero=['hero','center','hidden','sold'].includes(change)
    const point=toHero=>page.mouse.move(width/2+(toHero?160:-160),height/2)
    if(touch){
      await send('touchStart',down)
      await send('touchMove',aimedHero?right:left)
    }else{
      await point(aimedHero)
      await page.keyboard.down('g')
    }
    const preview=await page.evaluate(change=>{
      if(change!=='flick')draw()
      const detail=()=>document.querySelector('#common').dataset.damage
      const first=detail()
      if(change==='cross'||change==='refresh'||change==='hero'){
        boss.x=54
        hero.x=45
        if(change==='refresh')draw()
      }
      if(change==='loss')boss.hp=0
      if(change==='life')boss.life++
      if(change==='range')boss.x=40
      if(change==='immune')boss.invulnerable=200
      if(change==='hidden')Object.assign(hero,{revealed:0,hiddenUntil:200})
      if(['stunMark','silenceMark','resume'].includes(change)){
        // The last visible ring must survive the disabled button.
        const effect=change==='silenceMark'?'silence':'stun'
        game.player[effect]=game.time+1
        draw()
        if(detail())throw Error('Unexpected cast during '+effect)
        if(change!=='resume')boss.x=40
        game.player[effect]=0
        draw()
      }else if(change==='transientMark'){
        // The target is valid in both displayed frames. It left
        // range on the first of the two ticks in between.
        const tick=game.tick
        let steps=0
        game.tick=()=>boss.x=++steps===1?40:45
        skip()
        game.tick=tick
        if(steps!==2)throw Error('Expected two catch-up ticks, got '+steps)
      }else if(change.endsWith('Mark')||change==='newAim'){
        if(change==='immuneMark')boss.invulnerable=200
        else boss.hp=0
        draw()
        if(change==='recoverMark'){boss.hp=5000;draw()}
      }
      if(change.endsWith('Mark')||change==='newAim'){
        const button=document.querySelector('#common')
        return [first,detail()??null,game.input.castError,button.dataset.smiteHint,button.firstChild.textContent]
      }
      return [first,detail()]
    },change)
    const heroDamage=/^200 damage · /,bossDamage=/^640 damage$/
    assert.match(preview[0],aimedHero?heroDamage:bossDamage,change)
    if(change.endsWith('Mark')||change==='newAim')
      assert.deepEqual(preview.slice(1),[null,'Target unavailable','Target unavailable','—'],change)
    else assert.match(preview[1],aimedHero||change==='refresh'?heroDamage:bossDamage,change)
    if(change==='sold')await page.evaluate(async()=>{
      const {sell}=await import('./equipment.js')
      if(!sell(game.player,0)||game.player.jungle)throw Error('Expected to lose Smite Aura')
    })
    const turn=change==='turn'||change==='newAim'
    if(touch){
      if(turn||change==='center')await send('touchMove',turn?right:down)
      await send(change==='cancel'?'touchCancel':'touchEnd')
    }else{
      if(turn)await point(true)
      await page.keyboard.up('g')
    }
    const actual=await page.evaluate(()=>[boss.hp,hero.hp,game.player.commonReady,game.player.smiteSpeed])
    const canceled=change.endsWith('Mark')||['loss','life','range','immune','hidden','sold','cancel'].includes(change)
    const hitHero=turn||['refresh','hero'].includes(change)
    const dead=['loss','lostMark','newAim'].includes(change)
    assert.deepEqual(actual,[dead?0:canceled||hitHero?5000:4360,
      hitHero?2800:3000,canceled?0:210,hitHero?182:0],width+' '+change)
  }
  assert.deepEqual(errors,[])
  console.log(width+'x'+height,cases.length+Object.keys(taps).length,'Smite releases passed')
  await page.close()
}
async function run(){
  const browser=await launch()
  try{
    await check(browser,1280,720)
    // Native multi-event touch injection below requires Chrome's CDP.
    if(browser.browserType().name()==='webkit')return
    await check(browser,844,390)
  }finally{await browser.close()}
  const fallback=await launch.launchChrome({canvas:true})
  try{await check(fallback,390,844)}finally{await fallback.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
