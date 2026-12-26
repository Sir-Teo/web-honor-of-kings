// A disappearing target must not turn a directed lift into a generic
// attack, even when another visible enemy is under the crosshair.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,preciseAttack,precisionCast] of [[844,390,'precise','lift'],[390,844,'fan','adaptive']]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(12000)
      await page.addInitScript(settings=>localStorage.setItem('hok.preferences',JSON.stringify(settings)),
        {preciseAttack,precisionCast,autoAttack:false,autoBuy:false})
      await page.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            Object.assign(p,{x:50,y:50})
            window.foe=Object.assign(g.heroes[5],{x:55,y:50})
            window.creep=Object.assign(g.add(1,'minion',{x:55,y:50.8},4000,10,2),{skin:'wizard1',stun:100})
            window.advance=()=>frame(last+1000/tickRate)
          }`)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.tap('#play')
      const ranged=await page.evaluate(async()=>(await import('./heroes.js')).heroes.findIndex(h=>h.id===169))
      await page.locator('.roster button').nth(ranged).tap()
      await page.tap('.confirm button')
      await page.waitForSelector('#score time')
      await page.evaluate(()=>advance())
      const cdp=await page.context().newCDPSession(page)
      const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const b=await page.locator('#attack').boundingBox()
      const start={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
      const aim={...start,x:start.x+b.width*.68*5/16}
      async function aimAtFoe(){
        await send('touchStart',start)
        await send('touchMove',aim)
        assert.ok(await page.evaluate(()=>game.input.precision?.target===foe))
      }
      async function noStrike(reason){
        assert.ok(await page.evaluate(()=>{
          advance()
          return !game.lockedTarget()&&!game.player.lastStrike&&!game.input.bufferedAttack&&
            !game.input.precision&&game.attackTarget()===creep
        }),reason)
      }

      // A red release clears the saved lock. A portrait touched before
      // the gesture must not restore a lock or reserve an attack on lift.
      await page.evaluate(()=>{game.lockTarget(creep);advance()})
      const face=await page.locator('#portraits button:first-child').boundingBox()
      const held={x:face.x+face.width/2,y:face.y+face.height/2,id:2}
      const empty={...start,x:start.x-b.width*.6}
      await send('touchStart',held)
      await send('touchStart',held,start)
      await send('touchMove',held,empty)
      assert.ok(await page.evaluate(()=>game.lockedTarget()===creep&&
        game.input.precision&&!game.input.precision.pending&&!game.input.precision.target))
      await send('touchEnd',empty)
      assert.ok(await page.evaluate(()=>!game.lockedTarget()))
      await send('touchEnd')
      assert.ok(await page.evaluate(()=>!game.lockedTarget()&&!game.input.bufferedAttack),
        'an older portrait press overrode the precision unlock')

      await aimAtFoe()
      await page.evaluate(()=>{
        foe.hiddenUntil=game.time+2
        advance()
      })
      assert.ok(await page.evaluate(()=>!game.input.precision.target&&game.preciseTarget(game.input.precision)===creep))
      const status=page.locator('#status.pursuitEnded span')
      assert.equal(await status.textContent(),'Target lost · Aim again')
      assert.ok(await status.evaluate(el=>{
        const r=el.getBoundingClientRect()
        return r.left>=0&&r.right<=innerWidth&&r.height>0
      }))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/target-loss-aim-'+width+'.png'})
      await send('touchEnd')
      await noStrike('fading before release redirected the crosshair')
      assert.equal(await status.count(),0)

      await page.evaluate(()=>{foe.hiddenUntil=0})
      await aimAtFoe()
      await send('touchEnd')
      assert.ok(await page.evaluate(()=>game.lockedTarget()===foe))
      // Earlier hits in the next step resolve after the input is sampled,
      // but before the player chooses an attack.
      await page.evaluate(()=>game.later(null,.01,()=>game.hurt(game.heroes[1],foe,1e6,false,true)))
      await noStrike('defeat after release redirected the queued attack')

      // A deliberate new gesture can still attack the surviving minion.
      await send('touchStart',start)
      await send('touchMove',aim)
      assert.ok(await page.evaluate(()=>game.input.precision?.target===creep))
      await send('touchEnd')
      assert.ok(await page.evaluate(()=>{
        advance()
        return game.lockedTarget()===creep&&game.player.lastStrike?.target===creep
      }))
      assert.deepEqual(errors,[])
      console.log(width,height,preciseAttack,precisionCast,'loss before and after lift, fresh attack passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
