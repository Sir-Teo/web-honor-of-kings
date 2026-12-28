const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    for(const [width,height,mode,secondary] of [[320,568,'classic'],[740,320,'compact',true],[1280,720,'detailed']]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(20000)
      const send=touch&&await require('./send-touch.cjs')(p)
      const point=async(s,id)=>{
        const el=p.locator(s)
        await el.scrollIntoViewIfNeeded()
        const {x,y,width,height}=await el.boundingBox()
        return {id,x:x+width/2,y:y+height/2}
      }
      let thumb
      const press=async s=>{
        if(!thumb)return touch?p.tap(s):p.click(s)
        const tap=await point(s,2)
        await send('touchStart',thumb,tap)
        await send('touchEnd',tap)
      }
      // Drive the live match clock and pause just below the affordability threshold.
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            g.bot=g.defend=()=>{};g.wave=Infinity
            g.settings.autoBuy=false
            g.time=29
            window.game=g
            window.advance=()=>{for(let i=0;i<4;i++)frame(last+250)}
          }`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.confirm button')
      await p.waitForFunction(()=>!!window.advance)
      await p.evaluate(async()=>{
        const {purchase,indexOf}=await import('./equipment.js')
        const u=game.player
        u.gold=50000
        for(const id of [1123,1111,1311,1112,1421,1337]){
          if(!purchase(u,indexOf(id)))throw Error('Failed to fill inventory')
        }
        u.gold=637
        u.reviveReady=game.time+150
        advance()
        u.gold=637
      })
      // Keep the first contact on the field throughout the replacement.
      // Chrome won't synthesize a click for the second finger.
      if(secondary){
        thumb=await point('#stick',1)
        await send('touchStart',thumb)
      }
      if(touch)await press('#shop')
      else await p.keyboard.press('b')
      if(mode!=='classic'){
        await press('#shopLayout')
        await press('[data-layout="'+mode+'"]')
        await press('.goods [data-look]:has(img[src$="/1221.png"])')
      }else await press('.goods article:has(img[src$="/1221.png"]) [data-recipe]')
      const trigger=mode==='classic'?'#buyPart':'.takeGear'
      const modal='.gearReplace[open]',confirm=modal+' .gold',choice=n=>modal+' section button:nth-child('+n+')'
      let held
      const holdConfirm=async()=>{
        held=await point(confirm,2)
        if(touch)return thumb?send('touchStart',thumb,held):send('touchStart',held)
        await p.mouse.move(held.x,held.y)
        await p.mouse.down()
      }
      const release=()=>touch?send('touchEnd',held):p.mouse.up()
      const state=()=>p.evaluate(()=>[game.player.bag,game.player.gold,game.player.buildLog.length])
      const before=await state()
      assert.equal(await p.innerText(trigger),'Replace…')
      await press(trigger)
      assert.equal(await p.getAttribute(choice(6),'aria-description'),'Revive cooldown · 149s')
      await press(choice(2))
      assert.ok(await p.isDisabled(confirm))
      assert.match(await p.innerText(modal+' p'),/18 gold short/)
      if(secondary)await press(modal+' footer button:first-child')
      else await p.keyboard.press('Escape')
      await p.waitForSelector(modal,{state:'hidden'})
      assert.deepEqual(await state(),before)
      await press(trigger)
      if(touch)await press(choice(3))
      else await p.keyboard.press('3')
      // Income during a disabled press must not confirm the sale on lift.
      assert.ok(await p.isDisabled(confirm))
      await holdConfirm()
      await p.evaluate(()=>advance())
      assert.ok(await p.isEnabled(confirm))
      assert.equal(await p.getAttribute(choice(6)+' .gearClock','data-clock'),'148')
      const funded=await state()
      await release()
      assert.deepEqual(await state(),funded)
      // Changing to another affordable slot needs a fresh confirmation.
      await holdConfirm()
      await p.keyboard.press('5')
      assert.equal(await p.getAttribute(choice(5),'aria-pressed'),'true')
      assert.ok(await p.isEnabled(confirm))
      await release()
      assert.deepEqual(await state(),funded)
      await press(choice(3))
      assert.match(await p.innerText(modal+' p'),/Sell Ruby for 180 gold · 0 gold left/)
      assert.ok(await p.locator(modal).evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/gear-replace-'+width+'.png'})
      if(touch)await press(confirm)
      else await p.locator(confirm).press('Enter')
      await p.waitForSelector(modal,{state:'hidden'})
      if(thumb){
        await send('touchEnd')
        thumb=null
      }
      const [bag,gold,count]=await state()
      assert.equal(gold,0)
      assert.equal(bag.length,6)
      assert.ok(!bag.includes(before[0][2]))
      assert.equal(count,before[2]+2)
      assert.deepEqual(await p.evaluate(()=>game.player.buildLog.slice(-2).map(x=>[x.action,x.gold])),[['sell',180],['buy',-820]])
      // A concurrent automatic upgrade invalidates every slot in the old quote.
      await p.evaluate(()=>{
        game.settings.builds[game.player.hero.id]=[1121,1212,1212,1212,1212,1212]
        game.settings.autoBuy=true
        game.player.gold=5000
        advance()
      })
      if(mode==='classic')await press('.goods article:has(img[src$="/1311.png"]) [data-recipe]')
      else await press('.goods [data-look]:has(img[src$="/1311.png"])')
      await press(trigger)
      await press(choice(2))
      assert.ok(await p.isEnabled(confirm))
      assert.match(await p.getAttribute(modal+' .shopAuto','title'),/Storm Sword · 575 gold in 5s/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/shop-sale-auto-'+width+'.jpg'})
      await p.evaluate(()=>{for(let i=0;i<5;i++)advance()})
      assert.ok(await p.isHidden(modal+' .shopAuto'))
      assert.match(await p.innerText(modal+' p'),/Inventory changed/)
      assert.ok(await p.isDisabled(confirm))
      assert.equal((await state())[2],count+1)
      await press(modal+' footer button:first-child')
      assert.equal(await p.locator(modal).count(),0)
      // Switching away must clear the pending sale before showing Pause.
      const afterUpgrade=await state()
      await press(trigger)
      await press(choice(1))
      assert.ok(await p.isEnabled(confirm))
      await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
      await p.waitForSelector('.pauseMenu')
      assert.equal(await p.locator(modal).count(),0)
      assert.deepEqual(await state(),afterUpgrade)
      assert.deepEqual(errors,[])
      console.log(mode,width,height,'cancel, live price, held confirmation, sale, purchase, stale inventory and pause passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
