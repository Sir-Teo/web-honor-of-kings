// Run the real input handlers and frame loop with a controlled render clock.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[844,390,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(18000)
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            g.settings.autoAttack=false
            Object.assign(g.player,{x:50,y:50})
            Object.assign(g.heroes[5],{x:52,y:50})
            const creep=g.add(1,'minion',{x:49,y:50},4000,10,2)
            Object.assign(creep,{skin:'warrior1',hp:1,lane:1})
            const tick=g.tick.bind(g)
            let modes=[]
            g.tick=dt=>{
              modes.push(g.input.attackMode)
              tick(dt)
            }
            window.advance=steps=>{
              modes=[]
              frame(last+steps*1000/30)
              return [modes,g.player.attackAt!=null,g.player.lastStrike?.target.kind]
            }
          }`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const press=s=>touch?p.tap(s):p.click(s)
      await press('#play')
      await press('.confirm button')
      await p.waitForSelector('#score time')
      const advance=steps=>p.evaluate(n=>advance(n),steps)
      const ready=delay=>p.evaluate(s=>{
        Object.assign(game.player,{attackAt:null,next:game.time+s,busy:0})
      },delay)
      // The last-hit tap is too early to buffer. Its cooldown expires
      // inside the same video frame, on the seventh simulation step.
      await ready(.22)
      // The dispatch arrived after its timestamp's tick had run.
      await p.evaluate(()=>window.at=-2)
      if(touch)await press('#lastHit')
      else await p.keyboard.press('z')
      await advance(.25)
      const [modes,attacked]=await advance(7.75)
      assert.equal(attacked,false,'a released tap retried after the buffer window')
      assert.deepEqual(modes,['minion',...Array(7).fill(null)])
      // The same tap five ticks later is now inside the buffer window.
      await ready(.22)
      await p.evaluate(()=>window.at=5.5)
      if(touch)await press('#lastHit')
      else await p.keyboard.press('z')
      const [lateModes,lateHit,target]=await advance(8)
      assert.deepEqual(lateModes,[...Array(5).fill(null),'minion',null,null])
      assert.equal(lateHit,true)
      assert.equal(target,'minion')
      // A Mid Lane warrior pays floor(31 × 1.5) gold and 65 XP
      // on a solo last hit before passive income begins.
      for(let i=0;i<3;i++)await advance(8)
      assert.deepEqual(await p.evaluate(()=>[game.player.gold,game.player.xp]),[346,65])
      await p.evaluate(()=>window.at=0)
      // A valid buffer should still fire once, even with no button held.
      await ready(.15)
      if(touch)await press('#attack')
      else await p.keyboard.press('Shift+Space')
      const [buffered,hit,kind]=await advance(8)
      assert.equal(hit,true)
      assert.equal(kind,'hero')
      assert.deepEqual(buffered,[touch?'basic':'hero',...Array(7).fill(null)])
      if(touch&&browser.browserType().name()==='chromium'){
        const cdp=await p.context().newCDPSession(p)
        const send=async(type,...touchPoints)=>{
          await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
          // Chrome can acknowledge cancellation before dispatching both
          // fingers' events. Keep the test clock still until they arrive.
          if(type==='touchCancel')await p.waitForFunction(()=>!activeTouches.size)
        }
        const {x,y,width:w,height:h}=await p.locator('#attack').boundingBox()
        const attack={id:1,x:x+w/2,y:y+h/2}
        const box=await p.locator('.spell.s1').boundingBox()
        const skill={id:2,x:box.x+box.width/2,y:box.y+box.height/2}
        const aim={...skill,x:skill.x-28}
        await p.evaluate(()=>{
          const ids=window.activeTouches=new Set()
          addEventListener('pointerdown',e=>ids.add(e.pointerId),true)
          for(const type of ['pointerup','pointercancel'])addEventListener(type,e=>ids.delete(e.pointerId),true)
          Object.assign(game.heroes[5],{hp:20000,max:20000})
          game.player.ranks[1]=1
        })
        for(const preciseAttack of ['off','precise','fan']){
          await advance(8)
          await p.evaluate(mode=>Object.assign(game.settings,{preciseAttack:mode,precisionCast:'tap'}),preciseAttack)
          await ready(0)
          await send('touchStart',attack)
          await send('touchCancel')
          assert.deepEqual((await advance(3)).slice(0,2),[[null,null,null],false])
          for(const lostCapture of [false,true]){
            await ready(.15)
            if(lostCapture)await p.evaluate(()=>{
              const button=document.querySelector('#attack')
              button.addEventListener('gotpointercapture',e=>button.releasePointerCapture(e.pointerId),{once:true})
            })
            await send('touchStart',attack)
            assert.deepEqual((await advance(1)).slice(0,2),[['basic'],false])
            assert.ok(await p.evaluate(()=>!!game.input.bufferedAttack))
            if(lostCapture){
              // The browser delivers capture changes on the next pointer event.
              await send('touchMove',{...attack,x:attack.x-12})
              await send('touchMove',{...attack,x:attack.x-18})
            }else await send('touchCancel')
            assert.equal(await p.evaluate(()=>game.input.bufferedAttack),null)
            assert.deepEqual((await advance(8)).slice(0,2),[Array(8).fill(null),false])
            if(lostCapture)await send('touchEnd')
          }
          // Interrupting a hold cannot undo a swing already in progress.
          await ready(0)
          await send('touchStart',attack)
          assert.deepEqual(await advance(1),[['basic'],true,'hero'])
          const hp=await p.evaluate(()=>game.heroes[5].hp)
          await send('touchCancel')
          for(let i=0;i<2;i++)assert.deepEqual((await advance(8))[0],Array(8).fill(null))
          assert.ok(await p.evaluate(()=>game.heroes[5].hp)<hp)
          // Let go either side of the second thumb taking the wheel,
          // before the first attack tick. A canceled press must stay gone.
          for(const lift of ['before','after','cancel']){
            await ready(0)
            await p.evaluate(()=>window.at=.1)
            await send('touchStart',attack)
            if(lift==='before')await send('touchEnd')
            await p.evaluate(()=>window.at=.5)
            if(lift==='before')await send('touchStart',skill)
            else await send('touchStart',attack,skill)
            await p.evaluate(()=>window.at=.8)
            if(lift==='cancel'){
              await send('touchCancel')
              assert.deepEqual((await advance(3)).slice(0,2),[[null,null,null],false])
            }else{
              if(lift==='after')await send('touchEnd',attack)
              await send('touchMove',aim)
              await p.waitForSelector('#skillWheel')
              assert.deepEqual(await advance(3),[['basic',null,null],true,'hero'],preciseAttack+' '+lift)
              assert.ok(await p.evaluate(()=>game.input.aiming&&game.input.preview?.x<-.99))
              await send('touchCancel')
            }
            await p.evaluate(()=>window.at=0)
            await advance(8)
            await advance(8)
          }
        }
      }
      if(!touch){
        // A specialized tap temporarily overrides a held basic attack.
        await ready(.22)
        await p.keyboard.down('Space')
        await p.keyboard.press('z')
        assert.deepEqual(await advance(8),[['minion',...Array(7).fill('basic')],true,'hero'])
        await p.keyboard.up('Space')
        await advance(1)
        await p.evaluate(()=>window.at=2.5)
        await p.keyboard.down('Space')
        await p.evaluate(()=>window.at=6.5)
        await p.keyboard.up('Space')
        assert.deepEqual((await advance(8))[0],[null,null,...Array(4).fill('basic'),null,null])
      }
      assert.deepEqual(errors,[])
      console.log('Attack taps and catch-up passed',width,height)
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
