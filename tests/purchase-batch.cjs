// Time a purchase between two draws while walking across the first payout.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[844,390,true],[390,844,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(18000)
      await page.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            g.settings.autoBuy=g.settings.autoAttack=false
            g.time=29.8
            Object.assign(p,{x:48,y:50,roamClock:g.time,preorder:1411,xp:159.95,ranks:[0,1,0]})
            g.order({x:55,y:50})
            window.advance=n=>{frame(last+n*1000/tickRate);window.at=0}
          }`)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const press=s=>touch?page.tap(s):page.click(s)
      await press('#play')
      await press('.confirm button')
      await page.waitForSelector('#purchaseArea button:not([hidden])')
      const speed=await page.evaluate(()=>{
        window.at=6.5
        return game.walkSpeed(game.player)
      })
      if(touch)await press('#purchaseArea button:first-child')
      else await page.keyboard.press('v')
      const first=await page.evaluate(()=>{
        const p=game.player
        window.at=7.5
        return [game.time,p.buildLog[0].at,p.gold,p.x,game.walkSpeed(p)]
      })
      assert.deepEqual(first.slice(0,3),[30,30,53])
      assert.ok(Math.abs(first[3]-48-6*speed/30)<1e-6)
      assert.ok(first[4]>speed)
      if(!touch)await page.keyboard.press('1')
      const after=await page.evaluate(()=>{
        advance(10)
        const p=game.player
        return [game.time,p.level,p.ranks,p.x]
      })
      assert.deepEqual(after.slice(0,3),[904/30,2,touch?[0,1,0]:[1,1,0]])
      assert.ok(Math.abs(after[3]-first[3]-4*first[4]/30)<1e-6)
      // A player can buy while waiting to respawn. A pending automatic
      // upgrade must invalidate an old inventory slot before a sale.
      await page.evaluate(()=>{
        const p=game.player
        game.time=p.roamClock=60.8
        Object.assign(p,{gold:450,hp:0,deadUntil:80,preorder:1426})
        game.settings.autoBuy=true
        advance(1)
        p.autoOrder.at=61
      })
      await press('#shop')
      await press('.inventory button:first-child')
      await page.evaluate(()=>window.at=5.5)
      await press('#sell')
      assert.deepEqual(await page.evaluate(()=>{
        const p=game.player
        return [game.time,p.gold,p.bag.length,p.buildLog.at(-1).at]
      }),[61,3,1,61])
      assert.equal(await page.innerText('.equipment header strong'),'3 gold')
      await page.evaluate(()=>{game.settings.autoBuy=false;game.player.gold=5000;advance(6)})
      await press('.equipment nav button:has-text("Defense")')
      const offer='.goods [data-buy]:enabled'
      await page.waitForSelector(offer)
      await page.evaluate(()=>window.at=30.5)
      await press(offer)
      assert.deepEqual(await page.evaluate(()=>{
        const p=game.player
        return [game.time,p.bag.length,p.buildLog.at(-1).at]
      }),[1861/30,2,62])
      assert.deepEqual(errors,[])
      console.log(width,height,'walking, income, purchase, auto-buy race and respawn shop')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
