const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const watchActor=require('./watch-actor.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(10000)
      await watchActor(p)
      await p.route('**/aim.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('const r=reach(spec,aim),w=spec.width',`
            $&
            if(player===window.game?.player){
              if(spec.kind==='self')window.radius=spec.reach
              if(spec.kind==='dash')window.destination=spec.landing
            }`)
        await route.fulfill({response,body})
      })
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Wukong")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            window.inspectStaff=()=>{
              window.freeze=true
              const end=this.player.monkeyCast+5.5
              while(this.time<end)tick.call(this,1/30)
            }
            this.defend=()=>{}
            this.bot=()=>{}
            Object.assign(this.player,{x:48,y:50,ranks:[1,1,1],level:4})
            Object.assign(this.heroes[5],{x:53,y:50})
          }
          if(window.freeze)return
          tick.call(this,dt)
          const dash=this.player.staffDash
          if(!window.sampled&&dash&&this.time-dash.start>.05)window.sampled=window.freeze=true
        }
        window.lights=()=>world.children.filter(m=>m.visible&&m.name==='liu_van_01')
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.actor?.staff&&window.game?.time>0)
      assert.equal(await p.evaluate(()=>lights().length),0)
      if(hasTouch)await press('.spell.s0')
      else await p.keyboard.press('q')
      await p.waitForFunction(()=>lights().length===2&&game.player.empowered>game.time)
      for(let i=0;i<3;i++){
        const ends=await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
          const inverse=actor.staff.matrixWorld.clone().invert()
          resolve(lights().map(m=>m.position.clone().setFromMatrixPosition(m.matrixWorld).applyMatrix4(inverse).toArray()))
        })))
        assert.equal(ends.length,2)
        assert.ok(ends.every(([x,y,z])=>Math.hypot(x,y)<.01&&Math.abs(Math.abs(z)-1.504)<.001))
        assert.ok(ends[0][2]*ends[1][2]<0)
      }
      // Inspect the live charge after the old five-second cutoff.
      await p.evaluate(()=>inspectStaff())
      await p.waitForFunction(()=>game.player.shroud<=game.time&&lights().length===2)
      assert.ok(await p.evaluate(()=>game.player.empowered-game.time>1.4&&game.player.empowered-game.time<=1.500001))
      assert.equal(await p.evaluate(()=>game.player.busy),await p.evaluate(()=>game.player.monkeyCast))
      await p.waitForSelector('#attack.empowered[aria-label="Attack · The Great Sage"]')
      await p.waitForFunction(()=>window.radius===7&&window.destination?.x===51.5&&destination.y===50)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/staff-battle'+width+'.jpg'})
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      assert.equal(await p.innerText('.pauseMenu dt:text-is("Attack range") + dd'),'700')
      await press('#resume')
      await p.evaluate(()=>window.freeze=false)
      await p.waitForFunction(()=>game.player.busy<=game.time)
      if(hasTouch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>game.player.staffCombo===1&&!lights().length)
      await p.waitForSelector('#attack:not(.empowered)[aria-label="Attack"]')
      await p.waitForFunction(()=>window.freeze&&actor.last==='Atk4_2'&&actor.position.x===game.player.x)
      assert.ok(await p.evaluate(()=>actor.position.x>48&&actor.position.x<51.5))
      assert.deepEqual(await p.evaluate(()=>game.player.staffDash.to),{x:51.5,y:50})
      await p.evaluate(()=>window.destination=null)
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      assert.equal(await p.evaluate(()=>window.destination),null)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/staff-charge'+width+'.jpg'})
      await p.evaluate(()=>window.freeze=false)
      await p.waitForFunction(()=>!game.player.staffDash&&game.time>game.player.busy)
      await p.evaluate(()=>{
        window.freeze=true
        Object.assign(game.player,{x:48,y:50})
        Object.assign(game.heroes[5],{x:70,y:50})
        const camp=game.camps[0]
        Object.assign(camp,{x:52,y:50,hp:10,deadUntil:0})
        if(!game.cast(game.player,1,{x:1,y:0})||!camp.hp)throw Error('Expected approach before execute')
        window.freeze=false
        game.tick(.18)
        window.freeze=true
        if(camp.hp)throw Error('Vault missed camp')
        game.time=game.player.double.start+.5*15/(actor.clips.DoubleExecute.rows.length-1)
      })
      await p.waitForFunction(()=>actor.double.visible&&game.player.double.execute)
      // Check frame 15 of the loaded clip, including builds that trim the final hold.
      assert.ok(await p.evaluate(()=>{
        const {tracks,rows}=actor.clips.DoubleExecute
        let i=0
        return tracks.every(([key,prop])=>{
          const value=actor.double.bones[key][prop]
          const actual=value.toArray()
          const desired=value.clone().fromArray(rows[15],i)
          i+=actual.length
          if(prop==='quaternion')return value.angleTo(desired.normalize())<.001
          return value.distanceTo(desired)<.001
        })
      }))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/staff-finish'+width+'.jpg'})
      // Sample the moving hero separately from the stationary double.
      await p.evaluate(()=>game.time=game.player.leap.start+.5*8/(actor.clips.Spell2_2.rows.length-1))
      await p.waitForFunction(()=>{
        if(actor.last!=='Spell2_2'||Math.abs(actor.position.y-.08)>.001)return false
        const {tracks,rows}=actor.clips.Spell2_2
        let i=0
        return tracks.every(([key,prop])=>{
          const value=actor.bones[key][prop],desired=value.clone().fromArray(rows[8],i)
          i+=value.toArray().length
          return prop==='quaternion'?value.angleTo(desired.normalize())<.001:value.distanceTo(desired)<.001
        })
      })
      if(process.env.CAPTURE)await p.screenshot({path:'.work/staff-vault'+width+'.jpg'})
      await p.evaluate(()=>{
        game.hurt(game.heroes[1],game.heroes[5],1e6)
        game.notice('Azure Golem · +102 gold')
      })
      await p.waitForSelector('#announcement strong')
      const layout=await p.evaluate(()=>{
        const status=document.querySelector('#status').getBoundingClientRect()
        const banner=document.querySelector('#announcement').getBoundingClientRect()
        const clear=[...document.querySelectorAll('#buffs span')].every(el=>el.getBoundingClientRect().bottom<=banner.top)
        return clear&&status.height>0&&status.top>innerHeight*.55&&status.top>banner.bottom&&status.bottom<innerHeight
      })
      assert.ok(layout,'Both announcements should clear the airborne player')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/staff-notice'+width+'.jpg'})
      await p.evaluate(()=>game.time+=.3)
      await p.waitForFunction(()=>!actor.double.visible)
      assert.deepEqual(errors,[])
      console.log(width,height,'empowered staff alignment, charge and finishing double passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
