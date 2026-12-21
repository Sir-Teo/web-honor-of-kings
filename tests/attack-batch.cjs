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
      // Allow the windup and impact to resolve. A solo warrior last hit
      // pays 42 base + 21 bonus and 65 XP before passive income begins.
      for(let i=0;i<3;i++)await advance(8)
      assert.deepEqual(await p.evaluate(()=>[game.player.gold,game.player.xp]),[363,65])
      await p.evaluate(()=>window.at=0)
      // A valid buffer should still fire once, even with no button held.
      await ready(.15)
      if(touch)await press('#attack')
      else await p.keyboard.press('Shift+Space')
      const [buffered,hit,kind]=await advance(8)
      assert.equal(hit,true)
      assert.equal(kind,'hero')
      assert.deepEqual(buffered,[touch?'basic':'hero',...Array(7).fill(null)])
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
