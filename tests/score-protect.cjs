const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function check(browser,width,height,touch){
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const key=k=>p.keyboard.press(k)
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=mode=>process.env.CAPTURE&&p.screenshot({path:'.work/score-'+mode+'-'+width+'.png'})
  try{
    await p.route('**/battle.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
        if(!window.advance){
          ${require('./virtual-input.cjs')}
          g.bot=g.defend=()=>{}
          g.wave=Infinity
          g.settings.autoBuy=g.settings.autoAttack=false
          window.g=g
          window.advance=()=>frame(last+200)
        }`)
      await route.fulfill({response,body})
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.confirm button')
    await p.waitForFunction(()=>!!window.advance)
    await p.evaluate(()=>{
      g.time=96
      for(const [i,u] of g.heroes.entries()){
        Object.assign(u,{level:11,gold:5500+i*251,bag:[0,1,2,3,4,5],x:40+i,y:50})
        u.ranks[2]=2
      }
      window.ally=g.heroes[1]
      window.enemy=g.heroes[5]
      Object.assign(g.heroes[2],{hp:0,deadUntil:g.time+19})
      Object.assign(g.heroes[4],{hp:0,deadUntil:g.time+2,sanctuary:{x:45,y:51,hp:2000}})
      Object.assign(enemy,{revealed:200,hp:enemy.max*.55})
      ally.hp=ally.max*.1
      advance()
    })
    const rows=p.locator('.liveHero')
    await p.keyboard.down('Tab')
    await p.waitForSelector('#liveScore')
    assert.match(await p.textContent('#liveScore header small'),/^3 alive · Next in 2s$/)
    assert.equal(await rows.nth(1).getAttribute('data-health'),'critical')
    assert.equal(await rows.nth(2).getAttribute('data-health'),'dead')
    assert.equal(await rows.nth(4).getAttribute('data-health'),'revive')
    const strip=rows.nth(5).locator('.liveHealth')
    assert.match(await strip.getAttribute('aria-label'),/% HP/)
    await p.evaluate(()=>{
      enemy.revealed=0
      enemy.hiddenUntil=g.time+20
      advance()
    })
    assert.equal(await rows.nth(5).getAttribute('data-health'),'hidden')
    assert.match(await strip.getAttribute('aria-label'),/Out of sight/)
    assert.equal(await strip.evaluate(el=>el.style.getPropertyValue('--hp')),'')
    await capture('health')
    await p.evaluate(()=>{
      enemy.revealed=g.time+20
      g.heroes[4].sanctuary.hp=g.heroes[4].max
      g.heroes[4].deadUntil=g.time
      advance()
    })
    assert.match(await strip.getAttribute('aria-label'),/% HP/)
    assert.match(await p.textContent('#liveScore header small'),/^4 alive · Next in 19s$/)
    await p.keyboard.up('Tab')
    const open=async()=>{
      if(touch){await press('#score');await press('#scoreSignals')}
      else{await key('Tab');await key('s')}
      await p.waitForSelector('.pingBoards')
    }
    await open()
    const protect=i=>'[data-sender="'+i+'"] [data-ping=protect]'
    assert.equal(await p.locator('.pingSide [data-ping=protect]').count(),5)
    assert.equal(await p.locator('.enemy [data-ping=protect]').count(),0)
    assert.ok(await p.isDisabled(protect(2)))
    assert.ok(await p.isEnabled(protect(1)))
    assert.match(await p.textContent(protect(1)),/2 allies/)
    assert.deepEqual(await p.evaluate(()=>{
      const elements=document.querySelectorAll('.report,.pingSide [data-sender],.pingSide button')
      return [...elements].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>
        [el.className,el.dataset.ping,el.scrollWidth,el.clientWidth])
    }),[])
    await capture('protect')
    if(!touch){
      const b=await p.locator(protect(1)).boundingBox()
      await p.mouse.move(b.x+b.width/2,b.y+b.height/2)
      await p.mouse.down()
      await p.evaluate(()=>{ally.life++;advance()})
      await p.mouse.up()
      assert.ok(await p.isVisible('.pingBoards'))
      assert.ok(await p.evaluate(()=>!g.call&&!g.shareReady))
      await p.locator('[data-sender="1"] [data-ping=gold]').focus()
      await key('ArrowRight')
      assert.ok(await p.locator(protect(1)).evaluate(el=>el===document.activeElement))
      await key('ArrowDown')
      assert.ok(await p.locator('[data-sender="2"] [data-ping=spell]').evaluate(el=>el===document.activeElement))
      await key('ArrowUp')
      for(let i=0;i<3;i++)await key('ArrowRight')
      await key('Enter')
    }else await press(protect(1))
    assert.ok(await p.isHidden('.pingBoards'))
    assert.ok(await p.evaluate(()=>g.call?.heroTarget===ally&&g.call.life===ally.life&&
      g.call.responders.size===2&&g.shareReady>g.time&&g.teamMessages.at(-1).text==='Protect '+ally.hero.name))
    await open()
    assert.ok(await p.isDisabled(protect(1)))
    await p.evaluate(()=>{for(let i=0;i<6;i++)advance()})
    assert.ok(await p.isEnabled(protect(1)))
    // A normal portrait activation still shares just HP.
    await p.evaluate(()=>window.oldCall=g.call)
    await press('[data-sender="1"] [data-ping=hero]')
    assert.ok(await p.evaluate(()=>g.call===oldCall&&g.scoreMessage.text.endsWith('% HP')))
    assert.deepEqual(errors,[])
    console.log(width,height,'team availability, fog, Protect, cooldown and HP reporting passed')
  }finally{await p.close()}
}

;(async()=>{
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of [[1280,720,false],[320,568,true],[740,320,true],[568,320,true],[390,844,true]]){
      await check(browser,...size)
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
