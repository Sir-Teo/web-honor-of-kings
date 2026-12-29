// Keep the real touch dispatcher and combat clock, with control over how
// many simulation ticks elapse between a lift and its compatibility click.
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
            g.settings.autoBuy=g.settings.autoAttack=false
            window.draw=n=>{frame(last+n*1000/tickRate);window.at=0}
            window.reset=()=>{
              draw(8)
              Object.assign(p,{x:50,y:50,level:3,ranks:[1,1,0],points:1,autoAt:g.time+1})
              draw(1)
            }
          }`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#play')
      await p.tap('.roster button:has-text("Arthur")')
      await p.tap('.confirm button')
      await p.waitForFunction(()=>!!window.reset)
      await p.evaluate(()=>reset())
      await p.waitForSelector('.upgrade.s0')
      const stick=await center('#stick',1),right={...stick,x:stick.x+32},plus=await center('.upgrade.s0',2)
      const state=()=>p.evaluate(()=>[u.ranks,u.points,g.input.move.x,u.cd])
      await send('touchStart',stick)
      await send('touchMove',right)
      await send('touchStart',right,plus)
      await send('touchMove',right,{...plus,x:plus.x-40})
      await send('touchMove',right,plus)
      await send('touchEnd',plus)
      assert.deepEqual(await state(),[[1,1,0],1,1,[0,0,0]])

      // The same swipe can arrive as one move ending back on the plus.
      await send('touchStart',right,plus)
      const back={...plus,x:plus.x+2}
      await p.evaluate(([plus,back])=>{
        window.moveHistory={upgrade:[[.2,{...plus,x:plus.x-40}],[.6,back]]}
        window.at=.6
      },[plus,back])
      await send('touchMove',right,back)
      await p.waitForFunction(()=>!moveHistory.upgrade)
      await send('touchEnd',back)
      assert.deepEqual(await state(),[[1,1,0],1,1,[0,0,0]])

      // Show the same hold clock for both ways of inspecting a skill.
      // The steering thumb remains active through the inspection.
      const skillOne=await center('.spell.s0',2)
      const cue=p.locator('.inspectHold:not([hidden])')
      const ult=await center('.spell.s2',2)
      for(const [point,caption,panel,rank,tag] of [
        [plus,'Valiant Charge\nAuto 6s · Whirling Strike','#upgradePreview',1,'upgradePreview'],
        [skillOne,'Valiant Charge\nHold for details','#skillTip',1,'skillTip'],
        [ult,'Might of Excalibur\nLv. 4 · Hold for details','#skillTip',1,'lock'],
        [skillOne,'Valiant Charge\nTap to learn · Hold for info','#skillTip',0,'learn']
      ]){
        await p.evaluate(rank=>{reset();u.ranks[0]=rank;u.autoAt=g.time+6;draw(1)},rank)
        await send('touchStart',right,point)
        await p.evaluate(()=>draw(7))
        assert.equal(await cue.count(),0)
        await p.evaluate(()=>draw(8))
        await cue.waitFor()
        assert.equal(await cue.innerText(),caption)
        assert.ok(await cue.evaluate(el=>{
          const progress=+el.style.getPropertyValue('--inspected')
          const b=el.getBoundingClientRect(),safe=document.querySelector('#battleControls').getBoundingClientRect()
          const clear=[...document.querySelectorAll('#score,#portraits button,#allies,#combat button,#mini,#status>span')]
            .every(control=>{
              const r=control.getBoundingClientRect()
              return !r.width||!r.height||b.left>=r.right||b.right<=r.left||b.top>=r.bottom||b.bottom<=r.top
            })
          return clear&&el.scrollWidth<=el.clientWidth+1&&Math.abs(progress-.5)<.001&&b.left>=safe.left&&b.right<=safe.right&&
            b.top>=safe.top&&b.bottom<=safe.bottom&&getComputedStyle(el).pointerEvents==='none'
        }))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/inspect-'+tag+'-'+width+'.png'})
        await p.evaluate(()=>{draw(8);draw(8)})
        assert.ok(await p.isVisible(panel))
        if(tag==='upgradePreview'){
          assert.equal(await p.innerText(panel+' strong'),'Auto-upgrade in 5s')
          assert.equal(await p.innerText(panel+' .autoRanks'),'Whirling Strike · Rank 2')
          if(width===740)assert.ok(await p.evaluate(()=>{
            const panel=document.querySelector('#upgradePreview').getBoundingClientRect()
            const status=document.querySelector('#status>span').getBoundingClientRect()
            return status.width>0&&status.left>=panel.right&&status.right<=document.querySelector('.upgrade.s0').getBoundingClientRect().left
          }),'The rank card leaves the opening lane prompt readable beside it')
          if(process.env.CAPTURE)await p.screenshot({path:'.work/inspect-auto-'+width+'.png'})
        }
        if(tag==='learn')assert.match(await p.innerText(panel),/Lift to close · Tap skill to learn/)
        if(tag==='lock')assert.doesNotMatch(await p.innerText(panel),/without casting|Tap skill to learn/)
        assert.equal(await cue.count(),0)
        await send('touchEnd',point)
        assert.ok(await p.isHidden(panel))
        assert.deepEqual(await state(),[[rank,1,0],1,1,[0,0,0]])
      }

      // A small drift can end just inside the tap radius even if the
      // browser rounds the lift outside. A real movement past it cancels.
      for(const point of [plus,skillOne])for(const distance of [10.25,9.875]){
        const rank=point===plus?1:0
        await p.evaluate(rank=>{reset();u.ranks[0]=rank;draw(1)},rank)
        await p.evaluate(distance=>window.addEventListener('pointerdown',down=>{
          for(const [type,dx] of [['pointermove',distance],['pointerup',10.25]]){
            window.addEventListener(type,e=>{
              Object.defineProperties(e,{clientX:{value:down.clientX-dx},clientY:{value:down.clientY}})
            },{capture:true,once:true})
          }
        },{capture:true,once:true}),distance)
        await send('touchStart',right,point)
        const drift={...point,x:point.x-distance}
        await send('touchMove',right,drift)
        await send('touchEnd',drift)
        const learned=Number(distance<=10)
        assert.deepEqual(await state(),[[rank+learned,1,0],1-learned,1,[0,0,0]],width+' rank '+rank+' drag '+distance)
      }

      // Arthur prefers his second skill. A manual choice before tick three
      // wins even when the click arrives at tick five. Ties go to the timer.
      for(const at of [2,3,4]){
        await p.evaluate(()=>reset())
        await send('touchStart',right,plus)
        await p.evaluate(at=>{
          u.autoAt=(Math.round(g.time*30)+3)/30
          window.at=at
          window.addEventListener('pointerup',()=>{window.at=5},{capture:true,once:true})
        },at)
        await send('touchEnd',plus)
        assert.deepEqual(await state(),[at<3?[2,1,0]:[1,2,0],0,1,[0,0,0]])
      }

      // Another upgrade and level-up can leave a plus in the same slot.
      // The original finger must not spend a second point on a new rank.
      await p.evaluate(()=>reset())
      await send('touchStart',right,plus)
      await p.evaluate(()=>{g.upgrade(u,0);Object.assign(u,{points:1,level:5});draw(1)})
      await send('touchEnd',plus)
      assert.deepEqual(await state(),[[2,1,0],1,1,[0,0,0]])
      await send('touchEnd')

      // A primary touch has a compatibility click. Two available ranks
      // make a duplicate visible immediately, even before the next draw.
      await p.evaluate(()=>{reset();Object.assign(u,{level:5,points:3});draw(1)})
      await p.tap('.upgrade.s0')
      assert.deepEqual(await state(),[[2,1,0],2,0,[0,0,0]])
      await p.tap('.upgrade.s0')
      assert.deepEqual(await state(),[[3,1,0],1,0,[0,0,0]])
      // Gain a real level with two contacts down. A third finger can spend
      // the point without committing the cast or taking the stick.
      await p.evaluate(()=>{
        reset()
        Object.assign(u,{level:2,points:0,xp:0})
        draw(1)
      })
      await p.waitForSelector('.upgrade.s0',{state:'hidden'})
      const skill=await center('.spell.s1',2),aim={...skill,x:skill.x-26}
      await send('touchStart',stick)
      await send('touchMove',right)
      await send('touchStart',right,skill)
      await send('touchMove',right,aim)
      await p.waitForSelector('#skillWheel')
      await p.evaluate(()=>draw(1))
      assert.ok(await p.evaluate(()=>g.input.aiming))
      await p.evaluate(()=>{u.xp=170;draw(1)})
      await p.waitForSelector('.upgrade.s0')
      // A compatibility click landing on the newly visible plus has no
      // matching press. Only an intentional new contact can use it.
      await p.locator('.upgrade.s0').dispatchEvent('click',{detail:1})
      assert.deepEqual(await state(),[[1,1,0],1,1,[0,0,0]])
      const learn=await center('.upgrade.s0',3)
      await send('touchStart',right,aim,learn)
      // The toolbar can move the plus while two other fingers steer
      // and aim. The rank still belongs to the button pressed.
      await p.setViewportSize({width,height:height+64})
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      const held=await center('.upgrade.s0',3)
      assert.ok(Math.hypot(held.x-learn.x,held.y-learn.y)<.1,'upgrade moved under the finger')
      await send('touchEnd',learn)
      assert.deepEqual(await state(),[[2,1,0],0,1,[0,0,0]])
      assert.ok(await p.locator('.upgrade.s0').evaluate(el=>!el.style.position))
      assert.ok(await p.evaluate(()=>g.input.aiming&&!document.querySelector('#skillWheel').hidden))
      await send('touchEnd',aim)
      assert.ok(await p.evaluate(()=>u.whirlUntil>g.time&&!g.input.aiming&&g.input.move.x>.9))
      await send('touchEnd')
      // Assistive technology can activate a named HUD button with no
      // pointer down or up. Ignore the compatibility click from a finger.
      assert.deepEqual(await p.evaluate(()=>{
        const ability=document.querySelector('.spell.s0'),modes=[]
        const tick=g.tick
        g.tick=function(...args){
          const {attack,attackMode,attackPressed,tapReleased}=g.input
          if(attack)modes.push([attackMode,attackPressed,tapReleased])
          return tick.apply(this,args)
        }
        Object.assign(u,{level:2,ranks:[0,1,0],points:1,autoAt:g.time+10,busy:0,whirlUntil:0,cd:[0,0,0]})
        draw(2)
        const native=el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}))
        native(ability)
        const ignored=u.points===1
        ability.click()
        const learned=u.points===0&&u.ranks[0]===1&&!u.cd[0]
        ability.click()
        const cast=u.cd[0]>g.time&&!g.input.aiming&&!g.input.preview
        for(const id of ['attack','lastHit','attackTower']){
          const el=document.getElementById(id)
          native(el)
          draw(2)
          el.click()
          draw(2)
        }
        g.tick=tick
        return {ignored,learned,cast,modes}
      }),{ignored:true,learned:true,cast:true,modes:[['basic',true,true],['minion',true,true],['tower',true,true]]})
      // Focus left on a spell must not turn Space or Enter into a
      // second command. The report and live shop own all activations.
      if(width===740){
        await p.evaluate(()=>{
          Object.assign(u,{ranks:[0,1,0],points:1,autoAt:g.time+10,cd:[0,0,0]})
          document.querySelector('.spell.s0').focus()
        })
        await p.keyboard.press('Space')
        await p.keyboard.press('Enter')
        assert.ok(await p.isVisible('#shareLayer'))
        const blocked=()=>p.evaluate(()=>{
          document.querySelector('.spell.s0').click()
          return u.points===1&&!u.ranks[0]
        })
        assert.ok(await blocked())
        await p.keyboard.press('Escape')
        await p.keyboard.press('b')
        assert.ok(await p.isVisible('dialog[open]'))
        assert.ok(await blocked())
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'upgrade deadline, drag cancellation, rank changes and upgrades while aiming passed')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
