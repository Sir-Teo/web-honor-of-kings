const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,canvas,reduced] of [
      [1280,720,'high',false,false],[740,320,'eco',false,false],
      [390,844,'standard',true,false],[320,568,'standard',true,true]
    ]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:reduced?'reduce':'no-preference'})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const capture=async kind=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'flame-'+kind+width+'.jpg'})
      }
      await p.addInitScript(({canvas,quality})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(canvas){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        window.flameState=(model,scene)=>{
          const active=name=>scene.children.filter(o=>o.name===name&&o.visible)
          const orbs=active('huoqiu_fly_01')
          const ring=active('ms_CPgt_zw_01120')[0]
          const flames=active('MeiLin impact fire')[0]||active('MeiLin impact low')[0]
          const pos=m=>m.getWorldPosition(m.position.clone())
          const book=pos(model.getObjectByName('Bip001 Prop1'))
          return {gap:Math.min(...orbs.map(o=>pos(o).distanceTo(book))),count:orbs.length,
            impact:flames?.name,particles:flames?.geometry.drawRange.count/6,
            star:!!active('MeiLin impact star').length,
            halos:active('Glow_CPyc_fsw_011').length,ring:!!ring,scroll:ring?.material.map.offset.x,
            funnel:!!active('anqila_xuanfeng_a_RM').length,burst:!!active('baolie_van_01').length,
            core:!!active('MeiLin vortex core').length,coreX:active('MeiLin vortex core')[0]?.position.x,
            shell:active('anqila_qiu01_RM')[0]?.scale.x,
            rim:active('anqila_qiu02_RM')[0]?.quaternion.z,
            beam:!!active('anqila_van_01').length}
        }
      },{canvas,quality})
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text())
          .replace('let t=(now-played)/1000','let t=window.sample??(now-played)/1000')
          .replace('renderer.render(scene,camera)',`renderer.render(scene,camera)
            if(pick.id===142&&model.showSkill)window.preview={model,t,progress,slot:skillSlot}`)
        await route.fulfill({response,body})
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text())
          .replace('const weight=u.hero?strideWeight',`if(u===player&&u.hero.id===142)window.beamPose={a,elapsed,frame:elapsed*clip.rate}
            const weight=u.hero?strideWeight`)
          .replace('frames.prepare(remainder,','frames.prepare(0,')
          .replace('if(renderer||ending==null)skills.draw(hidden,visible,models,reduced.matches,aspect)',`
            skills.draw(hidden,visible,models,reduced.matches,aspect)
            if(fx.fire&&models.get(player))window.battle={model:models.get(player),scene:skillScene,t:game.time}`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Angela")')
      await p.waitForFunction(()=>!!window.preview)
      const full=quality!=='eco'
      async function stage(t,slot=0){
        await p.evaluate(t=>window.sample=t,t)
        await p.waitForFunction(slot=>preview.slot===slot&&preview.t===sample,slot)
        return p.evaluate(()=>flameState(preview.model,preview.model))
      }
      function released(frame,count){
        assert.equal(frame.count,count,JSON.stringify(frame))
        assert.equal(frame.halos,full?count:0)
        assert.ok(frame.gap<.0001,JSON.stringify(frame))
      }
      function vortex(frame,early){
        assert.equal(frame.count,0)
        assert.equal(frame.core,true,JSON.stringify(frame))
        assert.equal(frame.ring,full)
        assert.equal(frame.burst,early&&!reduced)
        assert.equal(frame.funnel,!early)
      }
      await p.evaluate(()=>window.sample=.11)
      await press('.skills button[title="Scorching Barrage"]')
      assert.equal((await stage(.11)).count,0)
      assert.equal((await stage(.12)).count,0)
      assert.equal((await stage(.16)).count,0)
      released(await stage(.2),5)
      assert.equal((await stage(.28)).count,5)
      await capture('preview')
      assert.equal((await stage(.87)).count,0)
      await p.evaluate(()=>window.sample=.12)
      await press('.skills button[title="Chaos Cinders"]')
      released(await stage(.2,1),1)
      vortex(await stage(.94,1),true)
      vortex(await stage(1.29,1),false)
      await capture('preview-cinders')
      vortex(await stage(1.4,1),false)
      assert.equal((await stage(3.8,1)).core,false)
      await p.evaluate(()=>window.sample=.22)
      await press('.skills button[title="Blazing Brilliance"]')
      // The preview scales the opening clip to the 800 ms opening.
      await p.waitForFunction(()=>preview.slot===2&&Math.abs(preview.progress-.22/.8)<1e-6)
      const preview=await p.evaluate(()=>flameState(preview.model,preview.model))
      assert.ok(Math.abs(preview.shell-2.7)<1e-5)
      assert.equal(preview.rim!=null,!full)
      await capture('preview-guard')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity;this.time=40
          Object.assign(this.player,{x:46,y:50,level:4,ranks:[2,1,1]})
          window.advance=n=>{game.input.beamAim={x:1,y:0};while(n--)tick.call(game,1/30)}
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.battle&&window.game)
      await p.evaluate(()=>game.cast(game.player,0,{x:1,y:0}))
      async function step(n){
        await p.evaluate(n=>advance(n),n)
        await p.waitForFunction(()=>battle.t===game.time)
        return p.evaluate(()=>flameState(battle.model,battle.scene))
      }
      assert.equal((await step(3)).count,0)
      assert.equal((await step(1)).count,0)
      assert.equal((await step(1)).count,0)
      released(await step(1),5)
      assert.equal((await step(2)).count,5)
      await capture('flight')
      assert.equal((await step(19)).count,0)
      assert.ok(await p.evaluate(()=>{
        Object.assign(game.heroes[5],{x:game.player.x+6,y:50,hp:9000,max:9000,shield:0})
        return game.cast(game.player,1,{x:1,y:0})
      }))
      vortex(await step(18),true)
      const impact=await step(3)
      assert.equal(impact.impact,'MeiLin impact '+(full?'fire':'low'))
      assert.equal(impact.particles,reduced?1:3)
      await capture('contact')
      const active=await step(7)
      vortex(active,false)
      await capture('vortex')
      const later=await step(6)
      assert.ok(Math.abs(later.coreX-active.coreX-.2)<.04,[active.coreX,later.coreX])
      assert.equal(active.scroll!==later.scroll,full&&!reduced)
      const end=await step(80)
      assert.ok(!end.core&&!end.ring&&!end.funnel&&!end.impact)
      assert.ok(await p.evaluate(()=>game.cast(game.player,2,{x:1,y:0})))
      assert.equal((await step(2)).shell,undefined)
      const opening=await p.evaluate(()=>window.beamPose)
      assert.equal(opening.a,'Spell3_1')
      assert.ok(Math.abs(opening.frame-24*(2/30)/.8)<1e-6)
      // Skip the handoff. A late draw still has to sample the channel
      // relative to the cast, not restart its loop on the next render.
      assert.ok(!(await step(6)).beam)
      assert.ok((await step(1)).beam)
      const guard=await step(18)
      const channel=await p.evaluate(()=>window.beamPose)
      assert.equal(channel.a,'Spell3_2')
      assert.ok(Math.abs(channel.frame-18*(27/30-.8)/.4)<1e-6)
      assert.ok(guard.beam&&Math.abs(guard.shell-2.7*1.33)<1e-5)
      assert.equal(guard.impact,'MeiLin impact '+(full?'fire':'low'))
      assert.equal(guard.rim!=null,!full)
      await capture('guard')
      assert.ok(await p.evaluate(()=>game.cast(game.player,2)))
      const stopped=await step(5)
      assert.ok(!stopped.beam&&stopped.shell)
      if(!full)assert.notEqual(stopped.rim,guard.rim)
      await capture('stopped')
      assert.equal((await step(68)).shell,undefined)
      await p.evaluate(()=>{
        const u=game.player
        Object.assign(game.heroes[5],{x:u.x+6,y:u.y,hp:9000,max:9000})
        u.cd[0]=0
        game.cast(u,0,{x:1,y:0,distance:6})
      })
      const volley=await step(20)
      assert.ok(volley.star)
      await capture('barrage')
      assert.ok(!(await step(4)).star)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,quality,canvas?'Canvas':'WebGL','Angela preview, spellbook release and vortex passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
