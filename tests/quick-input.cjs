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
        const {refreshGear}=await import('./equipment.js')
        refreshGear(u) // Apply level 3 stats before projecting an item change.
        draw(5)
      })
      await p.waitForSelector('#quick[data-seconds][aria-label*="Iron Sword"]')
      const stick=await center('#stick',1),right={...stick,x:stick.x+32}
      const skill=await center('.spell.s1',2),aim={...skill,x:skill.x-26}
      const offer=await center('#quick img',3)
      const receipts=()=>p.evaluate(()=>u.buildLog.map(r=>r.gold))
      await send('touchStart',stick)
      await send('touchMove',right)
      // Inspect the affordable item without stopping the joystick. A
      // repeated auto-buy can replace it with an identical offer.
      const panel=p.locator('#quickInfo')
      const shot=async name=>{
        const box=await panel.boundingBox()
        const prices=await p.locator('#purchaseArea').boundingBox()
        assert.ok(box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=height)
        assert.ok(box.y+box.height<=prices.y||box.y>=prices.y+prices.height,'keep prices clear')
        if(width>height){
          assert.ok(box.y+box.height<height/3,'keep center health bar clear')
          const clock=await p.locator('#score time').boundingBox()
          assert.ok(box.x+box.width<=clock.x,'keep match time clear')
        }
        if(process.env.CAPTURE)await p.screenshot({path:'.work/quick-'+name+'-'+width+'.png'})
      }
      const read=()=>p.evaluate(()=>{for(let i=0;i<4;i++)draw(8)})
      const cue=p.locator('.inspectHold:not([hidden])')
      async function checkOffer(title,price,button){
        await p.evaluate(()=>draw(7))
        assert.equal(await cue.count(),0)
        await p.evaluate(()=>draw(8))
        await cue.waitFor()
        assert.ok(await panel.isHidden())
        const seconds=await p.getAttribute(button,'data-seconds')
        assert.equal(await cue.innerText(),title+'\n'+price+' gold · '+(seconds?'Auto-buy in '+seconds:'Hold to inspect'))
        assert.ok(await cue.evaluate(el=>{
          const box=el.getBoundingClientRect(),safe=document.querySelector('#battleControls').getBoundingClientRect()
          const clear=[...document.querySelectorAll('#purchaseArea,#score,#mini,#allies,#combat button')].every(b=>{
            const r=b.getBoundingClientRect()
            return !r.width||!r.height||box.left>=r.right||box.right<=r.left||box.top>=r.bottom||box.bottom<=r.top
          })
          return clear&&box.left>=safe.left&&box.right<=safe.right&&box.top>=safe.top&&box.bottom<=safe.bottom&&
            el.scrollWidth<=el.clientWidth+1&&getComputedStyle(el).pointerEvents==='none'
        }),'Keep the held price clear of match controls')
        if(process.env.CAPTURE)await p.screenshot({path:'.work/quick-cue-'+price+'-'+width+'.png'})
      }
      await send('touchStart',right,offer)
      await checkOffer('Iron Sword',275,'#quick')
      await read()
      assert.match(await panel.textContent(),/Iron Sword/)
      assert.match(await panel.textContent(),/Attack \+20/)
      assert.match(await panel.textContent(),/1375 gold left/)
      assert.match(await panel.textContent(),/Auto-buy in \ds/)
      assert.equal(await p.getAttribute('#quick','aria-describedby'),'quickInfo')
      assert.ok(await p.evaluate(()=>g.input.move.x>.9))
      await shot('auto')
      await send('touchEnd',offer)
      assert.deepEqual(await receipts(),[])
      assert.ok(await panel.isHidden())
      assert.equal(await p.getAttribute('#quick','aria-describedby'),null)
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
      await read()
      assert.ok(await panel.isVisible())
      await p.evaluate(()=>{u.autoOrder.at=g.time+1/30;draw(1)})
      assert.ok(await panel.isHidden())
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
      // A late lift with no paint must still count as inspection.
      await p.evaluate(()=>{u.gold=300;draw(5)})
      await send('touchStart',await center('#quick img',1))
      await p.evaluate(()=>window.at=31)
      await send('touchEnd')
      assert.equal(await p.evaluate(()=>u.gold),300)
      await p.evaluate(()=>{u.gold=485;draw(32)})
      const upgrade=await center('#quick img',1)
      await send('touchStart',upgrade)
      await checkOffer('Meteor',485,'#quick')
      await read()
      assert.match(await panel.textContent(),/275 credit/)
      assert.match(await panel.textContent(),/Attack \+15/)
      assert.match(await panel.textContent(),/Release to close/)
      await shot('upgrade')
      const away={...upgrade,x:upgrade.x+50}
      await send('touchMove',away)
      await p.waitForFunction(()=>document.querySelector('#quickInfo').hidden)
      await send('touchEnd')
      assert.equal(await p.evaluate(()=>u.gold),485)
      // Inspect the alternate component, then let income promote the
      // full recipe. Don't transfer the hold to the new offer.
      await p.evaluate(async()=>{
        const {sell}=await import('./equipment.js')
        sell(u,0)
        u.gold=300
        draw(5)
      })
      await send('touchStart',await center('#quickAlt img',1))
      await checkOffer('Origin Crystal',300,'#quickAlt')
      await read()
      assert.equal(await p.getAttribute('#quickAlt','aria-describedby'),'quickInfo')
      assert.match(await panel.textContent(),/Origin Crystal/)
      assert.match(await panel.textContent(),/Builds into Meteor/)
      await shot('alternate')
      await p.evaluate(()=>{u.gold=760;draw(1)})
      assert.ok(await panel.isHidden())
      await send('touchEnd')
      assert.equal(await p.evaluate(()=>u.gold),760)
      // Rebuying an active does not clear its timer. A long press shows
      // the inherited cooldown even when no price or income changes.
      await p.evaluate(async()=>{
        const {preorder}=await import('./equipment.js')
        u.gold=2200
        preorder(u,11311)
        u.skyReady=g.time+3
        draw(5)
      })
      await send('touchStart',await center('#quick img',1))
      await read()
      const clock=panel.locator('.gearClock')
      assert.equal(await clock.getAttribute('data-clock'),'2')
      assert.equal(await clock.locator('img').getAttribute('alt'),'Dispel cooldown · 2s')
      await shot('timer')
      await read()
      assert.equal(await clock.getAttribute('data-clock'),'1')
      await read()
      assert.equal(await clock.getAttribute('data-clock'),null)
      await send('touchEnd')
      assert.equal(await p.evaluate(()=>u.bag.length),0)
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
