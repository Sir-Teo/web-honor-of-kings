const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const press=s=>touch?page.tap(s):page.click(s)
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.settings.autoAttack=g.settings.autoBuy=false
        window.advance=()=>frame(last+200)
      }`)
    await route.fulfill({response,body})
  })
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.confirm button')
    await page.waitForFunction(()=>!!window.advance)
    await page.evaluate(()=>{
      game.time=120
      Object.assign(game.player,{x:50,y:50,gold:12000})
      game.hurt(game.heroes[5],game.player,1e6)
      advance()
    })
    const route='.shopState .shopRoute'
    const header=async label=>{
      assert.ok(await page.isVisible('dialog[open] .equipment'))
      if(label){
        assert.ok(await page.isVisible(route),label+' control')
        assert.match(await page.innerText(route),new RegExp(label))
      }
      const {fits,buttons,gap,overlap}=await page.locator('.equipment header').evaluate(el=>{
        const fits=[el,...el.querySelectorAll('.shopState,button')].every(b=>{
          const r=b.getBoundingClientRect()
          return !r.width||r.left>=0&&r.right<=innerWidth&&b.scrollWidth<=b.clientWidth+1
        })
        const buttons=[...el.querySelectorAll('#shopLayout,#planPreview,#shopPresets,#resume')].map(b=>{
          const {x,y,width,height}=b.getBoundingClientRect()
          return [x,y,width,height]
        })
        const action=el.querySelector('.shopRoute:not([hidden])')?.getBoundingClientRect()
        const text=document.createRange()
        text.selectNodeContents(el.querySelector('.shopState span:last-of-type'))
        const gap=action?action.left-text.getBoundingClientRect().right:0
        const overlap=action&&[...el.parentElement.querySelectorAll('header button:not(.shopRoute),nav button')].some(b=>{
          const r=b.getBoundingClientRect()
          return r.right>action.left&&r.left<action.right&&r.bottom>action.top&&r.top<action.bottom
        })
        return {fits,buttons,gap,overlap}
      })
      assert.ok(gap>=0,'status overlaps '+label+' by '+(-gap)+'px at '+width)
      assert.ok(!overlap,'shop action overlaps another button at '+width)
      assert.ok(fits,'shop header overflow at '+width)
      return buttons
    }
    await press('#shop')
    const idle=await header('Route')
    await press(route)
    assert.equal(await page.locator('dialog[open]').count(),0)
    assert.ok(await page.isVisible('#signalMap.routing'))
    await press('[data-route=queue]')
    const map=await page.locator('#signalMap canvas').boundingBox()
    for(const [a,b] of [[.5,.5],[.28,.48]]){
      const x=map.x+a*map.width,y=map.y+b*map.height
      if(touch)await page.touchscreen.tap(x,y)
      else await page.mouse.click(x,y)
    }
    await press('[data-route=done]')
    assert.equal(await page.evaluate(()=>game.input.respawnRoute?.queue.length),1)
    const goal=await page.evaluate(()=>game.input.respawnRoute?.goal)
    assert.ok(goal)
    await press('#shop')
    assert.deepEqual(await header('Stop'),idle)
    assert.match(await page.getAttribute(route,'aria-label'),/\d+s\b/)
    if(process.env.CAPTURE)await page.screenshot({path:'.work/shop-route-'+width+'.png'})
    if(width===740){
      const total=async()=>Number((await page.getAttribute(route,'aria-label')).match(/(\d+)s total/)[1])
      const before=await total()
      await press('.equipment nav button:has-text("Boots")')
      await press('.goods button[data-buy]:has(img[src$="/1426.png"])')
      assert.equal(await page.evaluate(()=>{advance();return game.player.boots}),1426)
      // Only 0.2s passed. The faster walk must account for the rest.
      assert.ok(await total()<before-1,'buying boots did not shorten the queued ETA')
      assert.deepEqual(await header('Stop'),idle)
    }

    // Lift on the respawn tick before the next draw. The goal transfers
    // to a new order which must not inherit the old Stop press.
    const send=touch&&await sendTouch(page)
    const b=await page.locator(route).boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2
    if(touch)await send('touchStart',{x,y,id:1})
    else{await page.mouse.move(x,y);await page.mouse.down()}
    await page.evaluate(()=>{game.time=game.player.deadUntil-1/30;window.at=1})
    if(touch)await send('touchEnd')
    else await page.mouse.up()
    assert.deepEqual(await page.evaluate(()=>game.input.order?.goal),goal)
    await page.evaluate(()=>{window.at=0;advance()})
    assert.deepEqual(await header('Stop'),idle)
    const stopped=async()=>{
      assert.ok(await page.evaluate(()=>{advance();return !game.input.order&&!game.input.respawnRoute}))
      assert.deepEqual(await header(),idle)
    }
    await press(route)
    await stopped()
    if(!touch){
      await page.evaluate(()=>{game.order({x:50,y:50});advance()})
      await header('Stop')
      await page.focus(route)
      await page.keyboard.down('Space')
      const replacement=await page.evaluate(()=>{
        const prior=game.input.order
        game.order({x:28,y:48});advance()
        return game.input.order!==prior&&game.input.order?.goal
      })
      assert.ok(replacement)
      await page.keyboard.up('Space')
      assert.deepEqual(await page.evaluate(()=>game.input.order?.goal),replacement,'old Space stopped a new order')
      await page.keyboard.press('x')
      await stopped()
    }
    assert.deepEqual(errors,[])
    console.log(width,height,'shop route planning, stale respawn press, Stop and header fit passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    for(const size of [[320,568],[740,320],[1280,720],[440,260]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
