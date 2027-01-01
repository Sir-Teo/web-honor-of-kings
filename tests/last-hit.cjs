const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const tab='.pauseMenu nav button:nth-child(3)'
      const pause=()=>hasTouch?press('#pause'):p.keyboard.press('Escape')
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {deployWave}=await import('./waves.js')
        const {lastHitDamage}=await import('./strikes.js')
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const atlas=await (await fetch('./assets/bars.json')).json()
        const {unitParts}=await import('./assets/unit-bars.js')
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        proto.drawImage=function(img,...args){
          if(img.src?.endsWith('/bars.png')&&atlas.bl_base_timer_bar_Tag.every((n,i)=>n===args[i]))
            window.warning=true
          if(img.src?.endsWith('/bars.png')&&atlas.Battle_whiteHp2.every((n,i)=>args[i]===n))
            window.fill='Battle_whiteHp2'
          if(img.src?.endsWith('/unit-bars.png')&&unitParts.bl_soldier_enemy.every((n,i)=>args[i]===n))
            window.fill='bl_soldier_enemy'
          return draw.call(this,img,...args)
        }
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50})
            deployWave(this,1,2)
            window.creep=this.units.at(-1)
            Object.assign(creep,{x:52.8,y:50,hp:this.player.atk})
            window.limit=lastHitDamage(this,creep)
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.fill==='bl_soldier_enemy')
      assert.ok(await p.evaluate(()=>limit<creep.hp&&creep.baseDefense.armor===180))
      const moveWave=async distance=>{
        await p.evaluate(d=>{
          const portrait=innerWidth<innerHeight
          Object.assign(creep,{x:50+(portrait?0:d),y:50-(portrait?d:0)})
          window.warning=false
          window.fill=null
        },distance)
        await p.waitForFunction(()=>window.fill==='bl_soldier_enemy')
      }
      // Freeze combat while checking both indicators against the same
      // incoming shot. Neither hint may consume the tower projectile.
      await p.evaluate(()=>{
        window.liveTick=game.tick
        game.tick=()=>{}
        const tower=game.defenses.find(d=>d.kind==='tower'&&d.team===game.player.team)
        window.bolt={u:tower,v:creep,x:creep.x-1,y:creep.y,life:creep.life,speed:30,damage:60}
        game.shots.push(bolt)
        creep.hp=Math.floor(limit)+30
        window.fill=null
      })
      await p.waitForSelector('#lastHit.empowered')
      await p.waitForFunction(()=>window.fill==='Battle_whiteHp2')
      await p.evaluate(()=>{creep.hp=40;window.fill=null})
      await p.waitForSelector('#lastHit:not(.empowered)')
      await p.waitForFunction(()=>window.fill==='bl_soldier_enemy')
      await p.evaluate(()=>{
        if(game.shots.pop()!==bolt||creep.hp!==40)throw Error('preview changed combat')
        creep.hp=Math.floor(limit)+10
        creep.burn={owner:game.player,next:game.time+1/30,left:1}
        window.fill=null
      })
      await p.waitForSelector('#lastHit.empowered')
      await p.waitForFunction(()=>window.fill==='Battle_whiteHp2')
      await p.evaluate(()=>{creep.hp=20;window.fill=null})
      await p.waitForSelector('#lastHit:not(.empowered)')
      await p.waitForFunction(()=>window.fill==='bl_soldier_enemy')
      await p.evaluate(()=>{
        if(creep.burn.left!==1||creep.hp!==20)throw Error('preview consumed Crimson')
        creep.burn=null
        creep.hp=game.player.atk
        game.tick=liveTick
      })
      await moveWave(10.25)
      await p.waitForFunction(()=>window.warning)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/sharing'+width+'.jpg'})
      await moveWave(10)
      assert.equal(await p.evaluate(()=>warning),false)
      await p.evaluate(()=>Object.assign(creep,{x:52.8,y:50,hp:Math.floor(limit)}))
      await p.waitForSelector('#lastHit.empowered')
      await p.waitForFunction(()=>window.fill==='Battle_whiteHp2')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/lasthit'+width+'.jpg'})
      const toggle=async()=>{
        await pause()
        await press(tab)
        await press('[name=lastHitHints]')
        await press('#resume')
      }
      await toggle()
      await p.waitForFunction(()=>window.fill==='bl_soldier_enemy')
      await p.waitForSelector('#lastHit:not(.empowered)')
      await moveWave(10.25)
      assert.equal(await p.evaluate(()=>warning),false)
      await p.evaluate(()=>Object.assign(creep,{x:52.8,y:50}))
      await toggle()
      await p.waitForSelector('#lastHit.empowered')
      // Only a ready Frozen Breath can finish this caster. Check both
      // APK indicators and the resulting payout with the actual item.
      await p.evaluate(async()=>{
        const {indexOf,purchase}=await import('./equipment.js')
        const u=game.player
        u.gold=2100
        if(!purchase(u,indexOf(1234)))throw Error('Frozen Breath unavailable')
        u.frostbiteReady=game.time+30
        creep.hp=Math.ceil(limit)+35
        window.fill=null
      })
      await p.waitForSelector('#lastHit:not(.empowered)')
      await p.waitForFunction(()=>window.fill==='bl_soldier_enemy')
      await p.evaluate(()=>{game.player.frostbiteReady=game.time})
      await p.waitForSelector('#lastHit.empowered')
      await p.waitForFunction(()=>window.fill==='Battle_whiteHp2')
      if(hasTouch)await press('#lastHit')
      else await p.keyboard.press('z')
      await p.waitForFunction(()=>!creep.hp&&game.fx.some(f=>f.text==='+73g'&&f.lastHit))
      await p.waitForSelector('#lastHit:not(.empowered)')
      await p.evaluate(()=>{
        // Hold the units still across renders at each side of the share edge.
        game.tick=()=>{}
        game.time=40
        window.placeFalcon=d=>{
          const {x,y}=game.player,portrait=innerHeight>innerWidth
          const f=game.falcon
          Object.assign(f,{x:x+(portrait?0:d),y:y-(portrait?d:0),hp:1500,aggro:game.heroes[1]})
          Object.assign(game.heroes[1],{x:f.x-3,y:f.y+4})
          window.warning=false
        }
        placeFalcon(10.25)
      })
      await p.waitForFunction(()=>window.warning)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/camp-share'+width+'.jpg'})
      await p.evaluate(()=>{
        game.hurt(game.heroes[1],game.falcon,10,false,true)
        game.hurt(game.player,game.falcon,10,false,true)
        window.warning=false
      })
      await p.waitForFunction(()=>window.warning)
      await p.evaluate(()=>placeFalcon(10))
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      assert.equal(await p.evaluate(()=>warning),false)
      assert.deepEqual(errors,[])
      console.log(width,height,'Share warning, white bar, toggling, last hit and gold OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
