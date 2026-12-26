const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height,touch){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(15000)
  // Pause near the end of a real channel. The next cast should become
  // available while the failed release's notice would still be visible.
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.draw){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.draw=()=>{nextHud=0;frame(last)}
        g.settings.holdSkillInfo=g.settings.autoAttack=false
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.time=100
        Object.assign(p,{x:50,y:50,level:4,ranks:[2,1,1]})
        if(!g.cast(p,2,{x:1,y:0}))throw Error('Beam unavailable')
        for(let i=0;i<90;i++)g.tick(1/30)
        g.until=0
      }`)
    await route.fulfill({response,body})
  })
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const press=s=>touch?page.tap(s):page.click(s)
    await press('#play')
    await press('.roster button:has-text("Angela")')
    await press('#commonPick')
    await press('[data-common="sprint"]')
    await press('.confirm button')
    await page.waitForFunction(()=>!!window.draw)
    const paint=()=>page.evaluate(()=>draw())
    await paint()
    const button=page.locator('#common'),b=await button.boundingBox()
    const point={id:1,x:b.x+b.width/2,y:b.y+b.height/2}
    const send=touch&&await sendTouch(page)
    const down=()=>touch?send('touchStart',point):page.keyboard.down('g')
    const up=()=>touch?send('touchEnd'):page.keyboard.up('g')
    const hint=page.locator(touch?'#buffs [data-effect="castLock"]':'#castHint')
    assert.equal(await button.getAttribute('data-blocked'),'Channeling')
    assert.match(await button.getAttribute('aria-description'),/Channeling/)
    await down()
    await paint()
    assert.match(await hint.textContent(),/Channeling/)
    if(touch)await send('touchCancel')
    else{
      await page.keyboard.press('Escape')
      await up()
    }
    await paint()
    assert.ok(await page.evaluate(()=>!game.input.preview&&!game.player.commonReady&&game.until<=game.time))

    await down()
    await up()
    await paint()
    assert.ok(await page.evaluate(()=>!game.player.commonReady&&!game.player.sprintUntil))
    const notice='Sprint blocked · Channeling'
    assert.equal(await page.locator('#status > span').first().textContent(),notice)

    await down()
    await page.evaluate(()=>{
      for(let i=0;i<10;i++)game.tick(1/30)
      draw()
    })
    assert.equal(await button.getAttribute('data-blocked'),null)
    assert.doesNotMatch(await button.getAttribute('aria-description')||'',/Channeling/)
    assert.notEqual(await page.locator('#status > span').first().textContent(),notice)
    if(touch)assert.equal(await hint.count(),0)
    else assert.match(await hint.textContent(),/Release to cast/)
    assert.ok(await page.evaluate(()=>!game.player.commonReady))
    await up()
    await paint()
    assert.ok(await page.evaluate(()=>game.player.sprintUntil>game.time&&game.player.commonReady>game.time))
    assert.deepEqual(errors,[])
    console.log(width,height,'common spell channel, cancel, blocked release and held retry passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    for(const size of [[1280,720,false],[740,320,true],[320,568,true]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
