const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  const errors=[]
  page.setDefaultTimeout(18000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.settings.autoAttack=g.settings.autoBuy=false
        Object.assign(p,{x:50,y:50,gold:10000})
        Object.assign(g.heroes[5],{x:52,y:50})
        window.advance=n=>frame(last+n*1000/tickRate)
        window.defeat=()=>{
          // Re-arm the same item for each independent press. Keep the
          // real defeat and revival transitions, skipping the idle wait.
          p.reviveReady=p.revives=0
          g.hurt(g.heroes[5],p,1e6,false,true)
          if(!p.sanctuary)throw Error('Expected an in-place revival')
          g.time=p.deadUntil-3/tickRate
          advance(1)
          return p.life
        }
      }`)
    await route.fulfill({response,body})
  })
  const press=selector=>touch?page.tap(selector):page.click(selector)
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Gao Changgong")')
    await press('#commonPick')
    await press('[data-common=teleport]')
    await press('.confirm button')
    await page.waitForFunction(()=>!!window.advance)
    await page.evaluate(async()=>{
      const {purchase,indexOf}=await import('./equipment.js')
      if(!purchase(game.player,indexOf(1337)))throw Error('Sanctuary unavailable')
      advance(1)
    })
    const send=touch&&await sendTouch(page)
    const down=async selector=>{
      const b=await page.locator(selector).boundingBox()
      const x=b.x+b.width/2,y=b.y+b.height/2
      if(touch)await send('touchStart',{id:1,x,y})
      else{await page.mouse.move(x,y);await page.mouse.down()}
    }
    const up=()=>touch?send('touchEnd'):page.mouse.up()
    const state=()=>page.evaluate(()=>{
      const u=game.player
      return {recalling:!!u.recall,healing:u.recoveryReady>game.time,shadow:u.shadowReady>game.time,
        picking:!document.querySelector('#portalMap').hidden,attacking:u.attackAt!=null||!!game.input.attack}
    })
    const idle={recalling:false,healing:false,shadow:false,picking:false,attacking:false}
    for(const selector of ['#recovery','#recall','#common','#shadow','#attack']){
      const life=await page.evaluate(()=>defeat())
      assert.ok(await page.evaluate(()=>!game.player.hp&&!!game.player.sanctuary))
      await down(selector)
      // The life number increments on defeat, not on the revival tick.
      // An equality check alone will accept a touch begun while down.
      assert.equal(await page.evaluate(()=>{
        advance(3)
        return game.player.hp&&!game.player.sanctuary&&game.player.life
      }),life)
      await up()
      await page.evaluate(()=>advance(1))
      assert.deepEqual(await state(),idle,selector+' pressed during revival')
    }
    // A living press can also outlast its original life.
    await down('#recovery')
    await page.evaluate(()=>{defeat();advance(3)})
    await up()
    assert.deepEqual(await state(),idle,'Recovery from the previous life')

    // Fresh contacts on these same controls must still work.
    await press('#recovery')
    assert.ok((await state()).healing)
    await press('#recall')
    assert.ok((await state()).recalling)
    await press('#shadow')
    assert.ok((await state()).shadow)
    await press('#common')
    assert.ok((await state()).picking)
    assert.deepEqual(errors,[])
    console.log(width,height,'stale revival presses and fresh utility taps passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    for(const size of [[740,320],[320,568],[1280,720]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
