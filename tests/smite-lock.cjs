const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const webgl=process.env.WEBGL==='1'

async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  await page.addInitScript(()=>{
    let seed=83
    Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  })
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(webgl?45000:15000)
  // Freeze the match between input events. A held contact can lose its
  // target either before the next preview or after several HUD redraws.
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.draw){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.draw=()=>{nextHud=0;frame(last)}
        g.settings.holdSkillInfo=false
        g.time=180
        window.boss=g.bosses[0]
        window.camp=g.camps[0]
        window.foe=g.heroes[5]
        window.reset=locked=>{
          g.until=0
          Object.assign(p,{x:50,y:50,commonReady:0,smiteSpeed:0,primalUntil:200})
          Object.assign(boss,{x:45,y:50,hp:5000,invulnerable:0,returning:false})
          Object.assign(camp,{x:51,y:50,hp:camp.max,returning:false})
          Object.assign(foe,{x:54,y:50,hp:3000,shield:0,hiddenUntil:0,revealed:300,smiteSlow:0,invulnerable:0})
          if(!g.lockTarget(locked?boss:null,'objective'))throw Error('Cannot lock Overlord')
          draw()
        }
      }`)
    await route.fulfill({response,body})
  })
  const capture=async state=>{
    if(process.env.CAPTURE)await page.screenshot({path:'.work/smite-lock-'+(webgl?'3d-':'')+state+'-'+width+'.png'})
  }
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.tap('#play')
    await page.tap('.roster button:has-text("Wukong")')
    await page.tap('.confirm button')
    await page.waitForFunction(()=>!!window.draw)
    assert.equal(await page.locator('canvas[data-layer="ground"]').count(),Number(webgl))
    await page.evaluate(async()=>{
      const {purchase,indexOf}=await import('./equipment.js')
      if(!purchase(game.player,indexOf(1511)))throw Error('Hunting Knife unavailable')
    })
    const session=await page.context().newCDPSession(page)
    const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
    const button=page.locator('#common')
    const paint=()=>page.evaluate(()=>draw())
    // Chromium may defer the second touchMove until its next frame.
    const slide=async point=>{
      await page.evaluate(()=>{
        window.moved=false
        addEventListener('pointermove',()=>window.moved=true,{capture:true,once:true})
      })
      await send('touchMove',point)
      await page.waitForFunction(()=>window.moved)
      await paint()
    }
    for(const change of ['range','dead','life','between','return','drag','held','recenter','unlocked']){
      await page.evaluate(locked=>reset(locked),change!=='unlocked')
      if(change!=='unlocked')assert.equal(await button.getAttribute('data-smite-hint'),'Locked · Overlord')
      const b=await button.boundingBox()
      const down={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
      await send('touchStart',down)
      if(change!=='between'){
        await paint()
        assert.equal(await button.getAttribute('data-damage'),change==='unlocked'?'1600 damage':'640 damage')
      }
      if(change==='range')await capture('held')
      if(change==='return'||change==='recenter'){
        await slide({...down,x:down.x+44})
        assert.match(await button.getAttribute('data-damage'),/^200 damage · /)
      }
      if(!['held','recenter','unlocked'].includes(change)){
        const cleared=await page.evaluate(change=>{
          if(change==='range')boss.x=42
          else if(change==='life')boss.life++
          else boss.hp=0
          if(change==='between')camp.x=35 // Only the hero could inherit this tap.
          // Discard an expired lock exactly as the simulation does.
          game.lockedTarget()
          if(change!=='between')draw()
          return !game.input.lock
        },change)
        if(change!=='range')assert.ok(cleared,change)
      }
      if(change==='drag')assert.equal(await button.getAttribute('data-smite-hint'),'Target unavailable')
      if(['return','recenter','drag'].includes(change))await slide(change==='drag'?{...down,x:down.x+44}:down)
      const preview=await button.evaluate(b=>[b.dataset.damage??null,b.dataset.smiteHint,b.firstChild.textContent])
      if(change==='dead')await capture('lost')
      await send('touchEnd')
      const actual=await page.evaluate(()=>{
        draw()
        return [boss.hp,camp.max-camp.hp,foe.hp,game.player.commonReady,game.player.smiteSpeed]
      })
      if(change==='drag'){
        assert.match(preview[0],/^200 damage · /)
        assert.deepEqual(actual,[0,0,2800,210,182])
      }else if(change==='held'||change==='recenter'){
        assert.equal(preview[0],'640 damage')
        assert.deepEqual(actual,[4360,0,3000,210,0])
      }else if(change==='unlocked')assert.deepEqual(actual,[5000,1600,3000,210,0])
      else{
        assert.deepEqual(actual,[change==='range'||change==='life'?5000:0,0,3000,0,0],change)
        if(change!=='between')assert.deepEqual(preview,[null,'Target unavailable','—'],change)
        assert.equal(await page.evaluate(()=>game.until>game.time&&game.message),'Target unavailable',change)
        assert.equal(await page.locator('#status > span').first().textContent(),'Target unavailable',change)
        if(change==='dead')await capture('released')
      }
    }
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas','held Smite lock, stale release, drag, return and unlocked priority passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[740,320]]:[[740,320],[320,568]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
