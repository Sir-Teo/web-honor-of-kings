// Feed timestamped browser inputs between draws. Compare the actual distance
// travelled and turn timing with the same 30 Hz match on a smooth display.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[844,390,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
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
            g.settings.autoAttack=g.settings.autoBuy=false
            Object.assign(g.player,{x:48,y:50,runDistance:0})
            const tick=g.tick.bind(g)
            let path=''
            g.tick=dt=>{
              const {x,y}=g.input.move
              path+=x>.9?'R':y<-.9?'U':x||y?'?':'.'
              tick(dt)
            }
            window.advance=steps=>{
              path=''
              const before=g.player.runDistance,speed=g.walkSpeed(g.player)
              frame(last+steps*1000/30)
              return {path,walked:(g.player.runDistance-before)*30/speed}
            }
          }`)
        await route.fulfill({response,body})
      })
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Angela")')
      await press('.confirm button')
      await p.waitForFunction(()=>window.advance!=null)
      const send=touch&&await sendTouch(p)
      let held,center
      async function move(at,key){
        await p.evaluate(t=>window.at=t,at)
        if(touch){
          if(!held){
            const b=await p.locator('#stick').boundingBox()
            center={id:1,x:b.x+b.width/2,y:b.y+b.height/2}
            await send('touchStart',center)
          }
          if(key)await send('touchMove',{id:1,x:center.x+(key==='d'?32:0),y:center.y-(key==='w'?32:0)})
          else await send('touchEnd')
          await p.waitForFunction(k=>k==='d'?game.input.move.x>.9:k==='w'?game.input.move.y<-.9:
            !game.input.move.x&&!game.input.move.y,key||'')
        }else{
          if(held)await p.keyboard.up(held)
          if(key)await p.keyboard.down(key)
        }
        held=key
      }
      async function check(ticks,expected){
        const {path,walked}=await p.evaluate(n=>advance(n),ticks)
        console.log(width,expected,path,walked.toFixed(2),'steps moved')
        assert.equal(path,expected)
        assert.ok(Math.abs(walked-expected.replaceAll('.','').length)<1e-5)
      }
      await move(1.5,'d')
      await move(5.5)
      await check(8,'.RRRR...')
      await move(.5,'d')
      await move(3.5,'w')
      await check(8,'RRRUUUUU')
      await move(2.5)
      await check(4,'UU..')
      await move(-2,'d')
      await move(-1)
      await check(2,'R.')
      await move(.1,'d')
      await move(.2)
      await check(1,'R')
      await check(1,'.')
      // End a hold, then flick in a new direction within the same tick.
      await move(.1,'d')
      await check(1,'R')
      await move(.2)
      await move(.4,'w')
      await move(.8)
      await check(2,'U.')
      await move(6.5,'d')
      await move(10.5)
      await check(12,'......RR')
      await check(0,'RR..')
      if(touch){
        // A fresh thumb resting at center must not erase a completed flick.
        await move(.1,'d')
        await move(.4)
        await p.evaluate(()=>window.at=.7)
        await send('touchStart',center)
        await check(2,'R.')
        await send('touchEnd')
        // Retreat with a short drag and lift before the stun wears off.
        // No movement is possible yet, but the old route must stay stopped.
        await p.evaluate(()=>{
          const u=game.player
          game.order({x:u.x-3,y:u.y})
          game.order({x:u.x-4,y:u.y},null,true)
          u.stun=game.time+.2
          advance(0)
        })
        await move(.25,'d')
        await move(3.25)
        assert.deepEqual(await p.evaluate(()=>advance(4)),{path:'RRR.',walked:0})
        assert.equal(await p.evaluate(()=>!!game.input.order),false)
        await check(5,'.....')
        await move(.5,'d')
        await send('touchCancel')
        await check(4,'....')
        // A touch may move and lift before the browser dispatches a move.
        // Preserve exactly one tick for that flick and none for a rounded tap.
        await p.evaluate(()=>{
          window.addEventListener('pointermove',e=>e.stopImmediatePropagation(),{capture:true,once:true})
          window.at=.25
        })
        await send('touchStart',center)
        await send('touchMove',{...center,x:center.x+32})
        await send('touchEnd')
        await check(2,'R.')
        await send('touchStart',{id:1,x:Math.round(center.x),y:Math.round(center.y)})
        await send('touchEnd')
        await check(2,'..')
      }else{
        await p.evaluate(()=>window.at=.5)
        await p.mouse.move(740,360)
        await p.mouse.down({button:'right'})
        await p.mouse.move(820,360)
        await p.evaluate(()=>window.at=3.5)
        await p.mouse.move(640,210)
        await p.evaluate(()=>window.at=6.5)
        await p.mouse.up({button:'right'})
        await check(8,'RRRUUU..')
        // Start and stop a route without drawing a frame in between.
        const at=t=>p.evaluate(t=>window.at=t,t)
        const distance=()=>p.evaluate(()=>game.player.runDistance*30/game.walkSpeed(game.player))
        const mini=await p.locator('#mini').boundingBox()
        for(const [x,y] of [[820,360],[mini.x+mini.width*.7,mini.y+mini.height*.5]]){
          const before=await distance()
          await at(2.5)
          await p.mouse.click(x,y,{button:'right'})
          await at(6.5)
          await p.keyboard.press('x')
          await p.evaluate(()=>advance(8))
          const walked=(await distance())-before
          assert.ok(Math.abs(walked-4)<1e-5,'order followed by Stop moved '+walked+' ticks')
        }
        // Keep the first leg when the click becomes a drag mid-frame.
        const before=await distance()
        await at(1.5)
        await p.mouse.move(820,360)
        await p.mouse.down({button:'right'})
        await at(4.5)
        await p.mouse.move(640,210)
        await at(7.5)
        await p.mouse.up({button:'right'})
        await check(8,'UUU.')
        assert.ok(Math.abs((await distance())-before-6)<1e-5)
      }
      // Hold right over consecutive stalls, then release before Recovery.
      // Its command must commit the outstanding movement before checking HP.
      held=null
      await p.evaluate(()=>{
        game.time=28.5
        const u=game.player
        Object.assign(u,{x:47,y:50,speed:4,runDistance:0,hp:u.max/2,gold:300})
      })
      await move(.5,'d')
      await check(27,'RRRRRRRR')
      await move(17.5)
      await p.evaluate(()=>window.at=18)
      if(touch)await press('#recovery')
      else await p.keyboard.press('h')
      const result=await p.evaluate(()=>{
        const u=game.player
        return [game.time,u.gold,Math.round(u.runDistance*30/game.walkSpeed(u))]
      })
      assert.deepEqual(result,[30,303,44])
      await check(18,'')
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
