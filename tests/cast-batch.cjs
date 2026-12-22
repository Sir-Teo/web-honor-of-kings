// Exercise the real battle loop with two skill inputs between draws.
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
            g.settings.autoAttack=false
            g.time=29.8
            Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
            p.cd[1]=30
            window.casts=[]
            const cast=g.cast.bind(g)
            g.cast=(...args)=>{
              const ok=cast(...args)
              window.casts.push([g.time,p.gold,!!ok])
              return ok
            }
            window.advance=n=>frame(last+n*1000/tickRate)
          }`)
        await route.fulfill({response,body})
      })
      await page.goto('http://127.0.0.1:4180/')
      const press=s=>touch?page.tap(s):page.click(s)
      await press('#play')
      await press('.confirm button')
      await page.waitForSelector('#score time')
      const castAt=async ticks=>{
        await page.evaluate(t=>window.at=t,ticks)
        if(touch)await press('.spell.s1')
        else await page.keyboard.press('e')
      }
      // Both attempts occur between the same two draws. Only the second
      // is after the 30-second income and cooldown boundary.
      await castAt(5.5)
      await castAt(6.5)
      const result=await page.evaluate(()=>{
        advance(8)
        return [casts,game.time,game.player.whirlUntil]
      })
      assert.deepEqual(result,[[[899/30,300,false],[30,303,true]],902/30,35])
      // A long stall cannot cast a new skill at the start of the stall.
      await page.evaluate(()=>game.player.cd[1]=30.5)
      await castAt(16.5)
      const late=await page.evaluate(()=>{
        advance(17)
        return [casts.at(-1),game.time]
      })
      assert.deepEqual(late,[[918/30,303,true],919/30])
      // Arthur's speed boost must not apply retroactively to movement
      // that took place between the last draw and the skill press.
      if(!touch){
        const [x,speed]=await page.evaluate(()=>{
          window.at=.5
          return [game.player.x,game.walkSpeed(game.player)]
        })
        await page.keyboard.down('d')
        await page.evaluate(()=>window.at=4.5)
        await page.keyboard.press('q')
        const [after,boosted,finish]=await page.evaluate(()=>{
          const p=game.player
          const first=p.x,boosted=game.walkSpeed(p)
          advance(8)
          return [first,boosted,p.x]
        })
        assert.ok(boosted>speed)
        assert.ok(Math.abs(after-x-4*speed/30)<1e-6)
        assert.ok(Math.abs(finish-after-4*boosted/30)<1e-6)
        await page.keyboard.up('d')
      }
      await page.evaluate(()=>{
        window.at=5.5
        const p=game.player
        p.hp=p.max/2
        p.recoveryReady=game.time+4/30
      })
      if(touch)await press('#recovery')
      else await page.keyboard.press('h')
      const recovered=await page.evaluate(()=>{
        advance(8)
        return game.player.recoverUntil-game.time
      })
      assert.ok(Math.abs(recovered-4.9)<1e-6)
      // 27 ticks until a stalled draw, 18 more until the next press.
      // Even when the draw ran just 8 ticks the cast must see both payouts.
      await page.evaluate(()=>{
        game.time=31.5
        game.player.gold=306
        game.player.cd[1]=33
        game.settings.autoBuy=false
        advance(27)
      })
      await castAt(18)
      const stalled=await page.evaluate(()=>{
        advance(18)
        return [casts.at(-1),game.time,game.player.gold]
      })
      assert.deepEqual(stalled,[[33,312,true],33,312])
      // A movement key and a tap at the same instant must change the
      // direction of the skill without advancing the player's position.
      if(!touch){
        const origin=await page.evaluate(()=>{
          window.at=0
          const p=game.player
          p.cd[0]=0
          game.settings.dashAim='move'
          return [p.x,p.y,game.time]
        })
        await page.keyboard.down('a')
        await page.keyboard.press('q')
        const state=await page.evaluate(()=>{
          const p=game.player
          return [p.x,p.y,game.time,p.face.x,p.face.y]
        })
        assert.deepEqual(state,[...origin,-1,0])
        await page.keyboard.up('a')
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'cooldowns, casts and gold agree between draws')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
