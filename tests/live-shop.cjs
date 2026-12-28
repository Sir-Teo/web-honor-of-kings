const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const sendTouch=require('./send-touch.cjs')

// Feed exact render timestamps through the actual battle loop. The shop
// must observe the same 30 Hz steps and payouts as the score and bag.
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[740,320,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            g.time=29
            g.shareReady=30
            Object.assign(p,{x:48,y:50,gold:247})
            g.order({x:55,y:50})
            window.game=g
            window.advance=()=>{for(let i=0;i<4;i++)frame(last+250)}
          }`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.confirm button')
      await p.waitForSelector('#score time')
      if(hasTouch)await press('#shop')
      else await p.keyboard.press('b')
      await press('.equipment nav button:has-text("Boots")')
      const boot='.goods button[data-buy]:has(img[src$="/1411.png"])'
      assert.ok(await p.isDisabled(boot))
      assert.equal(await p.innerText('#resume time'),'00:29')
      await press('.goods article:has(img[src$="/1411.png"]) [data-recipe]')
      assert.ok(await p.isDisabled('#buyPart'))
      assert.ok(await p.isDisabled('.gearMsg'))
      await p.keyboard.press('q')
      await p.evaluate(()=>{window.button=document.querySelector('#buyPart');advance()})
      assert.equal(await p.innerText('#resume time'),'00:30')
      assert.equal(await p.innerText('.equipment header strong'),'250 gold')
      assert.equal(await p.innerText('.gearMsg'),'Can buy now')
      assert.ok(await p.evaluate(()=>button===document.querySelector('#buyPart')&&game.player.x>51&&game.time<30.01))
      await press('#buyPart')
      assert.equal(await p.innerText('.equipment header strong'),'0 gold')
      await p.evaluate(()=>advance())
      assert.equal(await p.innerText('.equipment header strong'),'3 gold')
      assert.equal(await p.locator('.inventory button').count(),1)
      await press('#shopPresets')
      await p.evaluate(()=>advance())
      assert.equal(await p.textContent('#resume time'),'00:32')
      await press('.shopPresets header button')
      if(hasTouch)await press('#resume')
      else await p.keyboard.press('b')
      await p.waitForSelector('dialog[open]',{state:'hidden'})
      await p.evaluate(()=>advance())
      assert.equal(await p.innerText('#shop b'),'9')
      await press('#shop')
      await press('#shopPresets')
      await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
      await p.waitForSelector('.pauseMenu')
      assert.equal(await p.locator('.shopPresets[open]').count(),0)
      await p.evaluate(()=>advance())
      assert.equal(await p.innerText('#score time'),'00:33')
      await press('#resume')
      await p.evaluate(()=>advance())
      assert.equal(await p.innerText('#score time'),'00:34')
      // Auto-buy must replace the component in place even with a preset
      // dialog on top. The five-minute switch unlock is a live deadline.
      await p.evaluate(async()=>{
        const {preorder}=await import('./equipment.js')
        game.settings.autoBuy=true
        game.player.gold=450
        preorder(game.player,1426)
      })
      await press('#shop')
      await press('.equipment nav button:has-text("Boots")')
      await press('#shopPresets')
      const countdown='.shopPresets .shopAuto'
      await p.evaluate(()=>advance())
      assert.match(await p.getAttribute(countdown,'aria-label'),/Boots of Deftness · 450 gold in 5s/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/shop-preset-auto-'+width+'.jpg'})
      await p.evaluate(()=>{for(let i=0;i<4;i++)advance()})
      assert.equal(await p.innerText(countdown),'Auto 1s')
      await p.evaluate(()=>advance())
      assert.ok(await p.isHidden(countdown))
      assert.equal(await p.locator('.shopPresets p').count(),0)
      await press('.shopPresets header button')
      assert.equal(await p.locator('.inventory img[src$="/1426.png"]').count(),1)
      const swap='.goods button[data-buy]:has(img[src$="/1421.png"])'
      await p.evaluate(()=>{game.player.bootReady=game.time+2;advance()})
      assert.match(await p.textContent(swap),/Switch in 1s/)
      await p.evaluate(()=>advance())
      assert.ok(await p.isEnabled(swap))
      assert.match(await p.textContent(swap),/Free switch/)
      await press(swap)
      assert.equal(await p.evaluate(()=>game.player.boots),1421)

      // Cross the same threshold in each direction without replacing
      // the card. Other disabled buttons must not receive redundant writes.
      await p.evaluate(()=>{game.settings.autoBuy=false})
      await press('.equipment nav button:has-text("Physical")')
      for(const mode of ['classic','compact','detailed']){
        if(mode!=='classic'){
          await press('#shopLayout')
          await press('#shopLayouts [data-layout='+mode+']')
        }
        const card='.goods [data-'+(mode==='classic'?'buy':'look')+']:has(img[src$="/1111.png"])'
        const saving=()=>p.locator(card).evaluate(b=>b.disabled||b.classList.contains('saving'))
        const setGold=gold=>p.evaluate(value=>{game.player.gold=value;advance()},gold)
        await setGold(260)
        assert.ok(await saving())
        await p.locator(card).evaluate(b=>{
          window.card=b
          window.writes=0
          new MutationObserver(rows=>writes+=rows.length).observe(b,{attributeFilter:['disabled','class']})
        })
        await setGold(265)
        assert.equal(await p.evaluate(()=>writes),0)
        await setGold(275)
        assert.ok(!await saving())
        await setGold(240)
        assert.ok(await saving())
        assert.ok(await p.locator(card).evaluate(b=>b===window.card))
      }
      // A primary touch can dispatch its click to the replacement button
      // at the same coordinates after an auto-buy has repainted the shop.
      const send=hasTouch&&await sendTouch(p)
      const prepare=async id=>p.evaluate(async id=>{
        const {preorder}=await import('./equipment.js')
        if(!preorder(game.player,id))throw Error('Preorder failed')
        game.settings.autoBuy=true
        advance()
        game.player.autoOrder.at=game.time+.5
      },id)
      const holdThroughPurchase=async selector=>{
        const button=p.locator(selector)
        if(hasTouch){
          const b=await button.boundingBox()
          await send('touchStart',{id:1,x:b.x+b.width/2,y:b.y+b.height/2})
        }else{
          await button.focus()
          await p.keyboard.down('Space')
        }
        await p.evaluate(()=>{advance();game.settings.autoBuy=false})
        if(hasTouch)await send('touchEnd')
        else await p.keyboard.up('Space')
      }
      const bag=()=>p.evaluate(async()=>{
        const {items}=await import('./equipment.js')
        return game.player.bag.map(i=>items[i].id)
      })
      await p.evaluate(()=>{game.player.gold=5000;advance()})
      await press('.goods [data-look]:has(img[src$="/1111.png"])')
      await press('.takeGear')
      await prepare(1121)
      await press('.goods [data-look]:has(img[src$="/1132.png"])')
      await press('.viewTree')
      assert.equal(await p.innerText('#buyPart'),'Buy · 1725')
      // Storm Sword consumes Iron Sword, removing Bloodweeper's credit.
      await holdThroughPurchase('#buyPart')
      assert.deepEqual(await bag(),[1421,1121])
      assert.equal(await p.innerText('#buyPart'),'Buy · 2000')
      await press('#recipeBack')
      await prepare(1158)
      const sword=p.locator('.shopTree button:has(img[src$="/1111.png"])').first()
      if(hasTouch)await sword.tap()
      else await sword.click()
      assert.equal(await p.innerText('.takeGear'),'Buy · 275')
      // Completing Bloodsoul removes this occurrence of Iron Sword.
      await holdThroughPurchase('.takeGear')
      assert.deepEqual(await bag(),[1421,1121,1158])
      assert.equal(await p.getAttribute('.shopTree [aria-pressed=true]','title'),'Bloodweeper · 1200 gold')
      assert.equal(await p.innerText('.takeGear'),'Buy · 1200')
      if(hasTouch)await press('.takeGear')
      else await p.locator('.takeGear').press('Enter')
      assert.deepEqual(await bag(),[1421,1121,1132])
      // At the free-switch deadline, the selected node can change item
      // (Boots of Speed) or disappear (the first Ruby under Guardian).
      await p.evaluate(async()=>{
        const {purchase,indexOf}=await import('./equipment.js')
        game.player.gold=5000
        if(!purchase(game.player,indexOf(1724)))throw Error('Cannot buy Guardian')
        advance()
      })
      for(const [tab,deadline,id,part,title] of [
        ['Boots','bootReady',1426,1411,'Boots of Deftness'],
        ['Roam','swapReady',1753,1311,'Guardian · Howl']
      ]){
        await p.evaluate(key=>{game.player[key]=game.time+2;advance()},deadline)
        await press('.equipment nav button:has-text("'+tab+'")')
        await press('.goods [data-look]:has(img[src$="/'+id+'.png"])')
        const piece=p.locator('.shopTree button:has(img[src$="/'+part+'.png"])').first()
        if(hasTouch)await piece.tap()
        else await piece.click()
        assert.equal(await piece.getAttribute('aria-pressed'),'true')
        const before=await bag()
        await p.evaluate(()=>advance())
        assert.deepEqual(await bag(),before)
        assert.equal(await p.getAttribute('.shopTree [aria-pressed=true]','title'),title+' · Free switch')
        assert.equal(await p.innerText('.takeGear'),'Switch')
        await press('.takeGear')
        assert.ok((await bag()).includes(id))
      }
      // Passive income first exposes a blocked Ruby. At 575 gold
      // Storm Sword can consume Iron Sword without a seventh slot.
      await p.evaluate(async()=>{
        const {purchase,sell,indexOf}=await import('./equipment.js')
        const u=game.player
        while(u.bag.length)sell(u,0)
        u.gold=5000
        for(const id of [1111,1212,1212,1212,1212,1212])purchase(u,indexOf(id))
        game.settings.builds[u.hero.id]=[1311,1121,1212,1212,1212,1212]
        game.settings.autoBuy=true
        u.gold=294
        advance()
      })
      const auto='.equipment .shopAuto'
      const geometry=()=>p.evaluate(()=>['#shopPresets','.goods','.inventory'].map(s=>{
        const {x,y,width,height}=document.querySelector(s).getBoundingClientRect()
        return [x,y,width,height]
      }))
      const stable=await geometry()
      assert.ok(await p.isHidden('#blockedOrder'))
      await p.evaluate(()=>{window.card=document.querySelector('.goods button');advance()})
      assert.equal(await p.innerText('#blockedOrder'),'Inventory full · Ruby')
      assert.deepEqual(await geometry(),stable)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/shop-full-'+width+'.jpg'})
      await p.evaluate(()=>{game.player.gold=572;advance()})
      assert.ok(await p.isHidden('#blockedOrder'))
      assert.equal(await p.innerText(auto),'Auto 5s')
      assert.equal(await p.getAttribute(auto,'aria-label'),'Auto-buy · Storm Sword · 575 gold in 5s')
      assert.ok(await p.evaluate(()=>card===document.querySelector('.goods button')))
      assert.deepEqual(await geometry(),stable)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/shop-auto-'+width+'.jpg'})
      await press('#shopPresets')
      assert.equal(await p.innerText(countdown),'Auto 5s')
      await p.evaluate(()=>{for(let i=0;i<4;i++)advance()})
      assert.equal(await p.innerText(countdown),'Auto 1s')
      await press('.shopPresets header button')
      assert.equal(await p.innerText(auto),'Auto 1s')
      await p.evaluate(()=>advance())
      assert.ok(await p.isHidden(auto))
      assert.deepEqual(await bag(),[1212,1212,1212,1212,1212,1121])
      // Inventory timers follow effect families. An upgrade preview must
      // also show the wait before the player commits gold to it.
      await p.evaluate(async()=>{
        const {purchase,sell,indexOf}=await import('./equipment.js')
        const u=game.player
        game.settings.autoBuy=false
        while(u.bag.length)sell(u,0)
        u.gold=30000
        for(const id of [11311,1141,1127,1227,1337,1724]){
          if(!purchase(u,indexOf(id)))throw Error('Cannot buy '+id)
        }
        const t=game.time
        Object.assign(u,{skyReady:t+54.5,curtainReady:t+120,manaShieldReady:t+2,reviveReady:t+150})
        game.roaming[u.team].ready=t+33
        advance()
      })
      const clocks=()=>p.locator('.inventory .gearClock').evaluateAll(icons=>icons.map(i=>i.dataset.clock||''))
      assert.deepEqual(await clocks(),['54','','119','1','149','32'])
      const sky='.inventory [aria-label="Pure Sky"]'
      assert.equal(await p.getAttribute(sky,'aria-description'),'Dispel cooldown · 54s')
      await press(sky)
      const detail='.gearDetail .gearClock'
      assert.equal(await p.getAttribute(detail,'data-clock'),'54')
      assert.ok(await p.locator('.inventory').evaluate(row=>{
        const slots=[...row.querySelectorAll('[data-frame]')]
        const sale=row.querySelector('#sell').getBoundingClientRect()
        return slots.length===6&&slots.every(b=>b.getBoundingClientRect().width>=31.9)&&
          sale.right<=innerWidth&&sale.bottom<=innerHeight
      }),'all six inventory icons stay legible beside Sell with an active selected')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/shop-timers-'+width+'.png'})
      await p.evaluate(()=>{window.sellButton=document.querySelector('#sell');advance()})
      assert.ok(await p.evaluate(()=>sellButton===document.querySelector('#sell')))
      assert.deepEqual(await clocks(),['53','','118','','148','31'])
      assert.equal(await p.getAttribute('.inventory [aria-label="Ardent Dominion"]','aria-description'),null)
      await press('#viewOwned')
      await press('.upgrades button:has(img[src$="/1157.png"])')
      const recipe='.goods .recipeInfo .gearClock'
      assert.equal(await p.getAttribute(recipe,'data-clock'),'53')
      await p.evaluate(()=>{window.buyButton=document.querySelector('#buyPart');advance()})
      assert.ok(await p.evaluate(()=>buyButton===document.querySelector('#buyPart')))
      assert.equal(await p.getAttribute(recipe+' img','alt'),'Dispel cooldown · 52s')
      await press('#recipeBack')
      await press('.inventory [aria-label="Sunchaser"]')
      await press('#bindItem')
      assert.deepEqual(await clocks(),['52','','117','','147','30'])
      assert.equal(await p.getAttribute(detail,'data-clock'),null)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'5v5 live movement, recipe income, purchase, presets, suspend and resume OK')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
