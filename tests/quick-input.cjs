// Use real touches and advance the battle clock while the purchase is held.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height] of [[740,320],[390,844],[320,568]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
      const errors=[]
      p.setDefaultTimeout(10000)
      p.on('pageerror',e=>errors.push(e.message))
      const client=await p.context().newCDPSession(p)
      const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
      const center=async(selector,id)=>{
        const {x,y,width,height}=await p.locator(selector).boundingBox()
        return {x:x+width/2,y:y+height/2,id}
      }
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.draw){
            ${require('./virtual-input.cjs')}
            window.g=g
            window.u=p
            g.wave=Infinity
            g.bot=g.defend=()=>{}
            g.settings.autoBuy=true
            g.settings.autoAttack=false
            window.draw=n=>{frame(last+n*1000/tickRate);window.at=0}
          }`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#play')
      await p.tap('.roster button:has-text("Arthur")')
      await p.tap('.confirm button')
      await p.waitForFunction(()=>!!window.draw)
      await p.evaluate(async()=>{
        const {editMatchBuild}=await import('./loadouts.js')
        editMatchBuild(u,g.settings,Array(6).fill(1111))
        Object.assign(u,{x:50,y:50,gold:1650,level:3,ranks:[1,1,0],points:0})
        draw(5)
      })
      await p.waitForSelector('#quick[data-seconds][aria-label*="Iron Sword"]')
      const stick=await center('#stick',1),right={...stick,x:stick.x+32}
      const skill=await center('.spell.s1',2),aim={...skill,x:skill.x-26}
      const offer=await center('#quick img',3)
      const receipts=()=>p.evaluate(()=>u.buildLog.map(r=>r.gold))
      await send('touchStart',stick)
      await send('touchMove',right)
      await send('touchStart',right,skill)
      await send('touchMove',right,aim)
      await p.evaluate(()=>draw(1))
      assert.ok(await p.evaluate(()=>g.input.aiming&&g.input.move.x>.9))
      // A third finger swipes off the offer and returns in one dispatch.
      // Keep the gold and both active controls on release.
      await send('touchStart',right,aim,offer)
      const back={...offer,x:offer.x+2}
      await p.evaluate(([offer,back])=>{
        window.moveHistory={quick:[[.2,{...offer,x:offer.x+42}],[.6,back]]}
        window.at=.6
      },[offer,back])
      await send('touchMove',right,aim,back)
      await p.waitForFunction(()=>!moveHistory.quick)
      await send('touchEnd',back)
      assert.deepEqual(await receipts(),[])
      assert.ok(await p.evaluate(()=>u.gold===1650&&g.input.aiming&&g.input.move.x>.9))
      // The next component looks identical. A lift on the original
      // countdown must not charge for the next copy as well.
      await send('touchStart',right,aim,offer)
      await p.evaluate(()=>{u.autoOrder.at=g.time+1/30;draw(1)})
      assert.deepEqual(await receipts(),[-275])
      assert.equal(await p.textContent('#shop b'),'1375','balance on the purchase frame')
      assert.equal(await p.getAttribute('#quick','data-seconds'),null)
      await send('touchEnd',offer)
      assert.deepEqual(await receipts(),[-275],'one auto-buy while the offer is held')
      assert.ok(await p.evaluate(()=>g.input.aiming&&g.input.move.x>.9))
      await send('touchStart',right,aim,offer)
      await send('touchEnd',offer)
      assert.deepEqual(await receipts(),[-275,-275],'a fresh tap can buy the next copy')
      await send('touchEnd',aim)
      assert.ok(await p.evaluate(()=>u.whirlUntil>g.time&&!g.input.aiming&&g.input.move.x>.9))
      await send('touchEnd')
      // A primary lift can also run overdue ticks before the HUD refresh.
      await p.evaluate(()=>draw(5))
      await send('touchStart',offer)
      await p.evaluate(()=>{u.autoOrder.at=g.time+1/30;window.at=2})
      await send('touchEnd')
      assert.deepEqual(await receipts(),[-275,-275,-275])
      await p.evaluate(()=>draw(5))
      await p.tap('#quick')
      assert.deepEqual(await receipts(),[-275,-275,-275,-275])
      // Income unlocks the second component of Meteor during a press.
      // The sword remains the same offer, including its actual touch target.
      await p.evaluate(async()=>{
        const {sell,preorder}=await import('./equipment.js')
        g.settings.autoBuy=false
        while(u.bag.length)sell(u,0)
        u.gold=275
        preorder(u,1124)
        draw(5)
        window.heldIcon=document.querySelector('#quick img')
      })
      assert.ok(await p.isHidden('#quickAlt'))
      await send('touchStart',offer)
      await p.evaluate(()=>{u.gold=300;draw(1)})
      assert.ok(await p.isVisible('#quickAlt'),'affordable on the first draw')
      assert.ok(await p.evaluate(()=>heldIcon.isConnected))
      await send('touchEnd')
      assert.deepEqual((await receipts()).filter(n=>n<0),Array(5).fill(-275))
      if(width===740){
        // Wide tablets change between a row of icons and a labeled
        // column at 510px. Both fingers share the original layout.
        const resize=async height=>{
          await p.setViewportSize({width:1180,height})
          await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
        }
        await resize(476)
        for(const height of [556,476]){
          await p.evaluate(async()=>{
            const {sell,preorder}=await import('./equipment.js')
            while(u.bag.length)sell(u,0)
            u.gold=300
            preorder(u,1124)
            draw(5)
          })
          const sword=await center('#quick img',1),crystal=await center('#quickAlt img',2)
          assert.equal(sword.y===crystal.y,height===556)
          await send('touchStart',sword)
          await send('touchStart',sword,crystal)
          await resize(height)
          assert.deepEqual(await center('#quick img',1),sword)
          assert.deepEqual(await center('#quickAlt img',2),crystal)
          const away={...sword,x:sword.x-35}
          await send('touchMove',away,crystal)
          await send('touchEnd',away)
          assert.deepEqual(await center('#quickAlt img',2),crystal)
          await send('touchEnd',crystal)
          assert.deepEqual(await p.evaluate(async()=>{
            const {items}=await import('./equipment.js')
            return u.bag.map(i=>items[i].name)
          }),['Origin Crystal'])
          assert.ok(await p.locator('#purchaseArea').evaluate(el=>!el.style.position))
        }
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'quick buy during simultaneous steering, aim and auto-buy passed')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
