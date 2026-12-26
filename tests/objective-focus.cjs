const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  page.setDefaultTimeout(15000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?page.tap(s):page.click(s)
  const offer=page.locator(touch?'#openingWalk.objectiveFocus':'#openingHint')
  const activate=()=>touch?offer.tap():page.keyboard.press('End')
  const capture=async state=>{
    if(process.env.CAPTURE)await page.screenshot({path:'.work/objective-focus-'+state+'-'+width+'.png'})
  }
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Hou Yi")')
    // Hold time between gestures. Run every actual walk and combat tick,
    // recording each committed basic even after its animation has expired.
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(){
        if(window.game)return
        const g=window.game=this
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.settings.autoAttack=g.settings.battleGuide=false
        g.time=227
        Object.assign(g.player,{x:50,y:50})
        window.boss=g.bosses[0]
        window.strikes=[]
        window.advance=(n=1)=>{
          while(n-->0){
            const previous=g.player.lastStrike
            tick.call(g,1/30)
            const hit=g.player.lastStrike
            if(hit&&hit!==previous)strikes.push(hit.target)
          }
        }
        advance()
      }
    })
    await press('.confirm button')
    await page.waitForFunction(()=>window.game?.time>=227)
    await press('#score')
    await press('[data-panel="2"]')
    await press('[data-pit="0"] [data-walk="0"]')
    await page.waitForSelector('dialog[open]',{state:'hidden'})
    assert.ok(await page.evaluate(()=>{
      const {input,player}=game
      if(!input.order?.goal||input.order.attackMove)return false
      const remaining=Math.round((240-game.time)*30)
      for(let i=0;i<remaining&&input.order;i++)advance()
      return !input.order&&!boss.hp&&game.time<240&&
        Math.hypot(player.x-boss.x,player.y-boss.y)<=2.5+1e-6&&
        !input.lock&&!input.bufferedAttack&&!strikes.length
    }),'walking ends at the empty pit without attacking')
    await page.waitForSelector('#status > span[data-walk="waiting"]')
    assert.equal(await offer.isVisible(),false)
    await page.evaluate(()=>advance(Math.round((240-game.time)*30)))
    await offer.waitFor()
    assert.match(await offer.innerText(),touch?/Lock & hit/i:/Hit Overlord/i)
    assert.match(await offer.innerText(),/Overlord/)
    assert.ok(await page.evaluate(()=>{
      if(game.time!==240||!boss.hp)return false
      advance(12)
      return boss.hp===boss.max&&!strikes.length&&!game.input.lock&&!game.input.order&&!game.input.bufferedAttack
    }),'spawn never issues an attack')
    await capture('offer')

    await activate()
    assert.ok(await page.evaluate(()=>{
      const {lock,bufferedAttack}=game.input
      return lock?.target===boss&&lock.source==='objective'&&
        bufferedAttack?.target===boss&&bufferedAttack.life===boss.life
    }),'explicit press reserves this Overlord')
    assert.ok(await page.evaluate(()=>{
      advance()
      return strikes.length===1&&strikes[0]===boss&&!game.input.bufferedAttack
    }),'the next simulation step commits the ready strike')
    await offer.filter({hasText:/Unlock/i}).waitFor()
    await capture('locked')
    assert.ok(await page.evaluate(()=>{
      advance(50)
      return boss.hp<boss.max&&strikes.length===1&&game.lockedTarget()===boss
    }),'the projectile lands and the lock alone does not repeat the attack')
    await activate()
    assert.ok(await page.evaluate(()=>{
      advance()
      return !game.input.lock&&!game.input.bufferedAttack&&!game.input.order&&strikes.length===1
    }),'the same control unlocks without an extra swing')
    assert.deepEqual(errors,[])
    console.log(width,height,'pre-spawn walk, explicit objective lock, single strike and unlock passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[740,320],[320,568],[1280,720]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
