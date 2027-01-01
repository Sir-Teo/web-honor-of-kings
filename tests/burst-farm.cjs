// Drive the real match at the boundary between attack input and tower fire.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const hero of ['Luban No.7','Wukong'])for(const [width,height,touch] of [[1280,720,false],[740,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(15000)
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
            window.advance=n=>frame(last+n*1000/tickRate)
          }`)
        await route.fulfill({response,body})
      })
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("'+hero+'")')
      await press('.confirm button')
      await p.waitForFunction(()=>!!window.advance)
      await p.evaluate(async()=>{
        const {lastHitDamage}=await import('./strikes.js')
        const atlas=await fetch('assets/bars.json').then(r=>r.json())
        const {unitParts}=await import('./assets/unit-bars.js')
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        proto.drawImage=function(img,...args){
          if(img.src?.endsWith('/bars.png')&&atlas.Battle_whiteHp2.every((n,i)=>args[i]===n))
            window.bar='Battle_whiteHp2'
          if(img.src?.endsWith('/unit-bars.png')&&unitParts.bl_soldier_enemy.every((n,i)=>args[i]===n))
            window.bar='bl_soldier_enemy'
          return draw.call(this,img,...args)
        }
        const p=game.player,tower=game.defenses.find(d=>d.kind==='tower'&&d.team===p.team)
        Object.assign(p,{next:game.time+.18},p.hero.id===167?{empowered:game.time+5}:{barrage:true})
        // Combat is frozen above. Keep the forecast targets stationary too.
        const m=game.add(1,'minion',{x:54,y:50},2000,10,2)
        Object.assign(m,{skin:'warrior1',lane:2,speed:0,reward:{gold:42,xp:65}})
        const total=lastHitDamage(game,m)
        window.placeShot=(tick,hp,damage)=>{
          window.bar=null
          m.hp=total*hp
          game.shots=[{v:m,u:tower,x:m.x-tick+.25,y:m.y,speed:30,life:m.life,damage:total*damage}]
          advance(0)
          return [document.querySelector('#lastHit').classList.contains('empowered'),window.bar]
        }
      })
      const shot=(...args)=>p.evaluate(args=>placeShot(...args),args)
      // Buffered on tick one and ready on six. The tower wins ties with
      // a newly queued staff hit, but Strafe resolves before the shot list.
      const white=[true,'Battle_whiteHp2'],red=[false,'bl_soldier_enemy']
      if(hero==='Wukong'){
        assert.deepEqual(await shot(15,.1,.5),red)
        assert.deepEqual(await shot(16,.1,.5),white)
        assert.deepEqual(await shot(15,1.2,.6),white)
      }else{
        assert.deepEqual(await shot(9,.1,.5),red)
        assert.deepEqual(await shot(10,.1,.5),white)
        // The same tower hit can steal a kill mid-burst or put a
        // healthier minion within reach of the final pulse.
        assert.deepEqual(await shot(12,.8,.6),red)
        assert.deepEqual(await shot(12,1.2,.6),white)
      }
      // The weaker minion dies to a tower on tick seven. The queued
      // attack should take the other caster even with hints turned off.
      assert.equal(await p.evaluate(()=>{
        const shot=game.shots[0]
        window.survivor=shot.v
        const m=game.add(1,'minion',{x:50,y:54},40,10,2)
        Object.assign(m,{skin:'archer1',lane:2,speed:0,reward:{gold:49,xp:40}})
        game.shots.push({...shot,x:m.x-6.75,y:m.y,v:m,life:m.life,damage:100})
        advance(0)
        return document.querySelector('#lastHit').classList.contains('empowered')
      }),true)
      await p.evaluate(()=>game.settings.lastHitHints=false)
      if(touch)await press('#lastHit')
      else await p.keyboard.press('z')
      await p.evaluate(()=>advance(1))
      assert.equal(await p.evaluate(()=>game.input.bufferedAttack?.mode),'minion')
      assert.ok(await p.evaluate(()=>game.input.bufferedAttack.target===survivor))
      await p.evaluate(()=>{advance(7);advance(8);advance(8);advance(8);advance(8)})
      assert.deepEqual(await p.evaluate(()=>[game.player.gold,game.player.xp,game.fx.filter(f=>f.lastHit).length]),[412,105,1])
      assert.deepEqual(errors,[])
      console.log(hero,width,height,'Buffered attack, white bar, minion control, 49 shared and 63 last-hit gold passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
