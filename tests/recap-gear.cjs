const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  page.setDefaultTimeout(20000)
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
        g.settings.autoBuy=g.settings.autoAttack=false
        window.advance=n=>frame(last+n*1000/tickRate)
      }`)
    await route.fulfill({response,body})
  })
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.confirm button')
    await page.waitForFunction(()=>!!window.advance)
    const item=await page.evaluate(async()=>{
      const {indexOf,preorder}=await import('./equipment.js')
      const {groundStop}=await import('./ground-route.js')
      const p=game.player
      game.time=120
      Object.assign(p,{x:50,y:50,gold:5000})
      game.hurt(game.heroes[5],p,1e6)
      if(!preorder(p,1121))throw Error('Expected a pending order')
      game.mapOrder([groundStop(p.spawn,{x:50,y:50})],false)
      advance(1)
      return indexOf(1333)
    })
    const state=()=>page.evaluate(()=>{
      const {bag,preorder,gold}=game.player
      return {bag,preorder,gold,route:game.input.respawnRoute}
    })
    const before=await state()
    assert.deepEqual(before.bag,[])
    assert.equal(before.preorder,1121)
    assert.ok(before.route?.goal)
    const inspect=page.locator('.liveRecap .recapGear')
    const recap=async()=>{
      await press('#deathRecap')
      await page.waitForSelector('dialog[open] .liveRecap')
      assert.equal(await inspect.count(),1,'missing live recap gear inspection')
      assert.equal(await inspect.getAttribute('data-item'),String(item))
      assert.match(await inspect.innerText(),/Inspect/)
      assert.ok(await inspect.locator('img').evaluate(async icon=>{
        await icon.decode()
        return icon.naturalWidth>0
      }),'the suggested item has a loaded icon')
      if(width>height){
        const attacker=await page.locator('.liveRecap .sources summary').first().boundingBox()
        assert.ok(attacker.y+attacker.height<=height,'first attacker should fit without scrolling')
      }
      await inspect.scrollIntoViewIfNeeded()
      assert.ok(await inspect.evaluate(el=>{
        const dialog=el.closest('dialog'),box=el.getBoundingClientRect()
        return dialog.scrollWidth<=dialog.clientWidth+1&&box.left>=0&&box.right<=innerWidth&&
          el.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))
      }),'Inspect fits and can be pressed')
    }
    await recap()
    if(process.env.CAPTURE)await page.screenshot({path:'.work/recap-gear-'+width+'.png'})
    if(touch)await inspect.tap()
    else await inspect.press('Enter')
    await page.waitForSelector('.equipment #recipeBack')
    assert.match(await page.innerText('.goods .recipeInfo'),/Ominous Premonition/)
    assert.ok(await page.isEnabled('#buyPart'))
    assert.deepEqual(await state(),before,'inspection changed the order, bag, balance or route')
    await press('#resume')
    await recap()
    const send=touch&&await sendTouch(page)
    // An automatic purchase can replace the suggested item under the
    // same button. A held key or tap belongs to the original recipe.
    if(touch){
      const b=await inspect.boundingBox()
      await send('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2,id:1})
    }else{
      await inspect.focus()
      await page.keyboard.down('Space')
    }
    await page.evaluate(async item=>{
      const {purchase}=await import('./equipment.js')
      if(!purchase(game.player,item))throw Error('Expected to buy the original item')
      advance(1)
    },item)
    if(touch)await send('touchEnd')
    else await page.keyboard.up('Space')
    assert.ok(await inspect.isVisible(),'a held press must not open the replacement item')
    assert.notEqual(await inspect.getAttribute('data-item'),String(item))
    const box=await inspect.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2
    if(touch)await send('touchStart',{x,y,id:1})
    else{await page.mouse.move(x,y);await page.mouse.down()}
    // The release itself must settle the respawn. There is no intervening
    // draw to dismiss the old recap, and the player's life ID stays equal.
    await page.evaluate(()=>{game.time=game.player.deadUntil-1/30;window.at=1})
    if(touch)await send('touchEnd')
    else await page.mouse.up()
    assert.ok(await page.evaluate(()=>game.player.hp>0&&!!game.input.order?.goal),'respawn and route at release')
    assert.equal(await page.locator('dialog[open] .equipment').count(),0,'stale release opened the shop')
    await page.evaluate(()=>advance(2))
    assert.equal(await page.locator('dialog[open]').count(),0)
    assert.deepEqual(errors,[])
    console.log(width,height,'recap recipe, inspection without purchase and stale release passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    for(const size of [[1280,720],[320,568],[740,320],[568,320]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
