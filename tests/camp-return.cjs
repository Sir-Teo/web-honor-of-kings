const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height,webgl){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(webgl?45000:16000)
  const press=s=>touch?p.tap(s):p.click(s)
  const send=touch&&await sendTouch(p)
  const action='.campGuide [data-start]'
  const hold=async()=>{
    if(touch){
      const b=await p.locator(action).boundingBox()
      await send('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2,id:1})
    }else{
      await p.focus(action)
      await p.keyboard.down('Space')
    }
  }
  const release=()=>touch?send('touchEnd'):p.keyboard.up('Space')
  const advance=()=>p.evaluate(()=>advanceFrame())
  const capture=async label=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/camp-'+label+'-'+width+(webgl?'-gl':'')+'.jpg'})
  }
  await p.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advanceFrame){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.time=29
        window.advanceFrame=()=>{for(let i=0;i<4;i++)frame(last+250)}
      }`)
    await route.fulfill({response,body})
  })
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.confirm button')
    await p.waitForFunction(()=>!!window.advanceFrame)
    assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
    await press('#score')
    await press('[data-panel="2"]')
    await press('[data-jungle]')
    const clocks=p.locator('[data-site][data-seconds]')
    assert.equal(await clocks.count(),16)
    assert.ok(await clocks.evaluateAll(sites=>sites.every(site=>{
      const b=site.getBoundingClientRect()
      return site.dataset.seconds==='1'&&site.getAttribute('aria-label').endsWith('Spawns in 1s')&&
        site.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
    })))
    assert.match(await p.innerText(action),/s after spawn$/)
    await capture('opening')
    await advance()
    assert.equal(await clocks.count(),0)
    // The allied pack is seen through the final kill. A late scout at
    // the opposite site cannot learn its countdown after a hidden clear.
    await p.evaluate(()=>{
      const g=game
      for(const side of [0,1]){
        const [head,cub]=g.camps.find(m=>m.side===side&&m.buff==='cheetah').wild.pack
        if(!side)Object.assign(g.player,head.spawn)
        g.hurt(side?g.heroes[5]:g.player,head,1e6)
        g.hurt(side?g.heroes[5]:g.player,cub,1e6)
        if(side)g.scout(g.player,head.spawn,5,3)
      }
      advanceFrame()
    })
    assert.equal(await clocks.count(),1)
    assert.match(await clocks.getAttribute('aria-label'),/^Allied Cheetah · Spawns in 69s$/)
    await press('[data-site].cheetah[data-seconds]')
    assert.match(await p.innerText('.campInfo'),/Spawns in 69s/)
    assert.match(await p.innerText(action),/s early$/)
    await press('[data-side="1"]')
    assert.match(await p.innerText('.campInfo'),/Out of sight/)
    assert.doesNotMatch(await p.innerText(action),/early|spawn/)
    await press('[data-side="0"]')
    await press('[data-camp="boar"]')
    await hold()
    await p.evaluate(()=>{
      Object.assign(game.player,{x:44,y:56})
      game.hurt(game.heroes[5],game.player,1e6)
      advanceFrame()
    })
    await release()
    assert.ok(await p.evaluate(()=>!game.input.respawnRoute&&!game.player.hp))
    assert.match(await p.innerText(action),/^Route · ~\d+s with respawn/)
    assert.ok(await p.evaluate(()=>{
      const from=document.querySelector('.campPath circle'),spawn=game.player.spawn
      const d=document.querySelector('dialog[open]')
      return +from.getAttribute('cx')===spawn.x&&+from.getAttribute('cy')===spawn.y&&
        d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1
    }))
    await capture('return')
    await hold()
    // Respawn on the actual release tick, before the next render.
    await p.evaluate(()=>{game.player.deadUntil=game.time+.1;window.at=3.5})
    await release()
    assert.ok(await p.evaluate(()=>game.player.hp&&!game.input.order))
    assert.match(await p.innerText(action),/^Walk · /)
    await p.evaluate(()=>{
      window.at=0
      game.time=95
      Object.assign(game.player,{x:44,y:56,baseGuardUntil:0})
      game.hurt(game.heroes[5],game.player,1e6)
      advanceFrame()
    })
    // The original Cheetah clock is still known. Keep the full
    // arrival estimate and the button edge in view on short phones.
    if(width===740&&!webgl)await p.setViewportSize({width:568,height})
    await press('[data-camp="cheetah"]')
    assert.match(await p.innerText(action),/with respawn · [0-9]+s after spawn/)
    await capture('late')
    assert.ok(await p.locator('dialog[open]').evaluate(d=>d.scrollHeight<=d.clientHeight+1))
    if(width===740&&!webgl)await p.setViewportSize({width,height})
    await press('[data-camp="boar"]')
    await hold()
    await p.evaluate(()=>{
      for(const side of [1,0])document.querySelector('[data-side="'+side+'"]').click()
    })
    await release()
    assert.ok(await p.evaluate(()=>!game.input.respawnRoute&&!game.player.hp))
    await hold()
    await advance()
    await release()
    assert.ok(await p.evaluate(()=>{
      const order=game.input.respawnRoute
      const site=game.camps.find(c=>!c.side&&c.buff==='boar').spawn
      return order?.avoid&&!order.attackMove&&!game.input.order&&!document.querySelector('dialog[open]')&&
        Math.hypot(order.goal.x-site.x,order.goal.y-site.y)<game.player.range
    }))
    assert.deepEqual(errors,[])
    console.log(width,height,'camp clocks, hidden clear, stale walk, respawn and safe route passed')
  }finally{await p.close()}
}

;(async()=>{
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const size of webgl?[[740,320]]:[[740,320],[320,568],[1280,720]])await check(browser,...size,webgl)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
