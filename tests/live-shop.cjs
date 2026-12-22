const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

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
      await p.evaluate(()=>{for(let i=0;i<6;i++)advance()})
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
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'5v5 live movement, recipe income, purchase, presets, suspend and resume OK')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
