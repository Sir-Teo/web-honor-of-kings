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
      const assets=new Set()
      p.on('request',r=>assets.add(r.url().split('/').pop()))
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const capture=async kind=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'oak-'+kind+width+'.jpg'})
      }
      await p.addInitScript(({canvas,quality})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(canvas){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        window.vaultState=(model,scene,index)=>{
          const visible=name=>scene.children.filter(m=>m.name===name&&m.visible)
          const arrows=visible('ms_jian_zhuli_001')
          const trail=visible('tuowei01 (1)')[0]
          const pos=m=>m.getWorldPosition(m.position.clone())
          const bow=model.getObjectByName('Bip001 Prop'+(1+index%2))
          return {arrows:arrows.length,trail:!!trail,segments:trail?.geometry.drawRange.count/6,
            rays:visible('Ray_a_0002').length,flash:!!visible('baoguang').length,
            gap:arrows.length?Math.min(...arrows.map(m=>pos(bow).distanceTo(pos(m)))):null}
        }
        window.windState=scene=>{
          const visible=name=>scene.children.filter(o=>o.name===name&&o.visible)
          const rings=visible('Circle_a_0015')
          const glow=visible('YuJi/glow')[0]
          return {inner:visible('Circle_a_0006').length,outer:rings.length,
            opacity:glow?.geometry.attributes.color.array[3]??0,
            phases:rings.map(m=>[m.scale.x,m.material.opacity,m.rotation.z,m.material.map.offset.x])}
        }
        window.oakState=(model,scene,camera)=>{
          const find=name=>scene.children.find(o=>o.name===name&&o.visible)
          const ray=find('Ray_a_0022'),trail=find('tuowei00')
          const effect=ray||find('plane_ryan_008')
          const pos=m=>m.getWorldPosition(m.position.clone())
          const bow=model.getObjectByName('Bip001 Prop2')
          const tip=ray&&camera&&pos(ray).project(camera)
          const count=name=>(find('YuJi/'+name)?.geometry.drawRange.count||0)/6
          return {tip,ring:count('ring'),stars:count('star'),wake:!!find('yuanhuan_ryan_0025'),
            impact:!!find('baoguang'),gap:effect&&pos(effect).distanceTo(pos(bow)),active:!!ray,trail:!!trail,
            length:trail?.scale.y,halo:!!find('Glow_h_0000'),vault:!!find('ms_jian_zhuli_001')}
        }
      },{canvas,quality})
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text())
          .replace('let t=(now-played)/1000','let t=window.sample??(now-played)/1000')
          .replace('renderer.render(scene,camera)',`renderer.render(scene,camera)
            if(pick.id===174&&model.showSkill)window.preview={model,t,slot:skillSlot,camera}`)
        await route.fulfill({response,body})
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text())
          .replace('frames.prepare(remainder,','frames.prepare(0,')
          .replace('if(renderer||ending==null)skills.draw(hidden,visible,models,reduced.matches,aspect)',`
            skills.draw(hidden,visible,models,reduced.matches,aspect)
            if(fx.yu&&models.get(player))window.battle={model:models.get(player),scene:skillScene,t:game.time}`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Consort Yu")')
      await p.waitForFunction(()=>!!window.preview)
      const high=quality!=='eco'
      assert.equal(assets.has('yu-trail.png'),high)
      assert.equal(assets.has('yu-ray.png'),high)
      assert.ok(assets.has('yu-smoke.png'))
      assert.ok(assets.has('oak-core.png'))
      assert.equal(assets.has('oak-ring.png'),high)
      assert.equal(assets.has('oak-star.png'),high)
      assert.equal(assets.has('oak-flash.png'),!high)
      assert.ok(assets.has('yu-winds.png'))
      await p.evaluate(()=>window.sample=.24)
      await press('.skills button[title="Protecting Winds"]')
      async function winds(t){
        await p.evaluate(t=>window.sample=t,t)
        await p.waitForFunction(()=>preview.slot===1&&preview.t===sample)
        return p.evaluate(()=>windState(preview.model))
      }
      const early=await winds(.24)
      assert.equal(early.inner,Number(high))
      assert.equal(early.outer,1)
      assert.ok(Math.abs(early.opacity-(high?100:80)/255)<1e-6)
      const pair=await winds(.7)
      assert.equal(pair.outer,2)
      assert.ok(pair.phases[0][0]>pair.phases[1][0])
      assert.ok(pair.phases.every(f=>f[3]===(reduced?0:.7)))
      await capture('winds')
      assert.equal((await winds(1.2)).inner,0)
      assert.equal((await winds(1.85)).outer,2)
      assert.deepEqual(await winds(2),{inner:0,outer:0,opacity:0,phases:[]})
      assert.deepEqual(await winds(.7),pair)
      await p.evaluate(()=>window.sample=.42)
      await press('.skills button[title="Vaulting Shot"]')
      async function volley(t,index=0){
        await p.evaluate(t=>window.sample=t,t)
        await p.waitForFunction(()=>preview.slot===2&&preview.t===sample)
        return p.evaluate(i=>vaultState(preview.model,preview.model,i),index)
      }
      assert.equal((await volley(.593)).arrows,0)
      for(let i=0;i<6;i++){
        const frame=await volley([.594,.66,.66,.66,.792,.792][i],i)
        assert.ok(frame.gap!=null&&frame.gap<.0001,JSON.stringify({i,width,frame}))
      }
      const peak=await volley(.8)
      assert.equal(peak.arrows,5)
      assert.equal(peak.trail,high&&!reduced)
      assert.equal(peak.rays>0,high&&!reduced)
      await capture('volley')
      assert.equal((await volley(.98)).arrows,2)
      const landing=await volley(1.1)
      assert.equal(landing.arrows,0)
      assert.equal(landing.trail,high&&!reduced)
      assert.equal(landing.flash,false)
      assert.ok((await volley(1.2)).flash)
      assert.equal((await volley(.98)).trail,high&&!reduced)
      assert.equal((await volley(.42)).trail,false)
      const finished=await volley(1.8)
      assert.ok(!finished.arrows&&!finished.flash&&!finished.rays&&!finished.trail)
      await p.evaluate(()=>window.sample=.616)
      await press('.skills button[title="Oak Bolt"]')
      async function stage(t){
        await p.evaluate(t=>window.sample=t,t)
        await p.waitForFunction(()=>preview.slot===0&&preview.t===sample)
        return p.evaluate(()=>oakState(preview.model,preview.model,preview.camera))
      }
      function attached(frame,active){
        assert.ok(frame.gap<.0001,JSON.stringify(frame))
        assert.equal(frame.active,active)
        assert.equal(frame.halo,active)
        assert.equal(frame.vault,false)
      }
      const charging=await stage(.616)
      attached(charging,false)
      assert.equal(charging.ring,reduced?0:high?2:3)
      assert.equal(charging.wake,false)
      await capture('draw')
      assert.equal((await stage(.66)).active,false)
      assert.equal((await stage(.725)).active,false)
      assert.ok((await stage(.726)).active)
      const flash=await stage(.71)
      assert.equal(flash.stars,high&&!reduced?2:0)
      assert.equal(flash.ring,0)
      assert.equal(flash.wake,!reduced)
      await capture('release')
      const preview=await stage(.91)
      assert.equal(preview.trail,!reduced)
      assert.ok(preview.gap>.5&&preview.active&&!preview.vault)
      await capture('preview')
      assert.equal((await stage(1.10)).trail,false)
      assert.equal((await stage(1.05)).wake,false)
      const end=await stage(1.12)
      assert.ok(Math.abs(end.tip.x)<.74&&Math.abs(end.tip.y)<.8,JSON.stringify(end.tip))
      if(!reduced)assert.ok(Math.abs(end.tip.x)>.45)
      await capture('end')
      assert.equal((await stage(1.135)).active,true)
      assert.equal((await stage(1.136)).active,false)
      assert.equal((await stage(1.38)).impact,true)
      await capture('impact')
      assert.equal((await stage(1.59)).impact,false)
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity;this.time=40
          Object.assign(this.player,{x:44,y:50,level:4,ranks:[2,1,1]})
          window.advance=n=>{while(n--)tick.call(game,1/30)}
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.battle&&window.game)
      await p.evaluate(()=>game.cast(game.player,0,{x:1,y:0}))
      async function step(n){
        await p.evaluate(n=>advance(n),n)
        await p.waitForFunction(()=>battle.t===game.time)
        return p.evaluate(()=>oakState(battle.model,battle.scene))
      }
      const chargeLabel=()=>p.locator('#buffs').textContent()
      await step(10)
      assert.match(await chargeLabel(),/Oak Bolt 50%/)
      attached(await step(8),false)
      assert.match(await chargeLabel(),/Oak Bolt 90%/)
      await capture('charge')
      assert.equal((await step(2)).active,false)
      assert.doesNotMatch(await chargeLabel(),/Oak Bolt/)
      const released=await step(1)
      assert.equal(released.active,false)
      assert.equal(released.stars,high&&!reduced?2:0)
      assert.equal(released.wake,!reduced)
      await capture('flash')
      const moving=await step(6)
      assert.equal(moving.trail,!reduced)
      if(!reduced)assert.ok(Math.abs(moving.length-33*(27/30-.726))<.0001)
      assert.ok(moving.active&&moving.halo&&!moving.vault)
      await capture('flight')
      // Its center leaves ordinary hero sight before the last trail frame.
      const fog=await step(6)
      assert.ok(!fog.active&&!fog.trail)
      await p.evaluate(()=>game.scout(game.player,{x:58,y:50},3,1))
      const late=await step(1)
      assert.ok(late.active&&!late.trail,JSON.stringify({width,late}))
      assert.equal((await step(7)).active,false)
      await p.evaluate(()=>{
        Object.assign(game.player,{x:40,y:48,bonus:{speed:200}})
        Object.assign(game.heroes[5],{x:47.5,y:48,max:20000,hp:20000})
        if(!game.cast(game.player,2,{x:1,y:0}))throw Error('Vault cast failed')
        game.heroes[5].x=51
      })
      await step(26)
      const active=await p.evaluate(()=>vaultState(battle.model,battle.scene,0))
      assert.equal(active.arrows,5)
      assert.equal(active.trail,high&&!reduced)
      assert.equal(active.rays>0,high&&!reduced)
      await capture('vault')
      await step(8)
      assert.equal((await p.evaluate(()=>vaultState(battle.model,battle.scene,0))).arrows,2)
      await step(6)
      const fading=await p.evaluate(()=>vaultState(battle.model,battle.scene,0))
      assert.equal(fading.arrows,0)
      assert.equal(fading.trail,high&&!reduced)
      await step(24)
      const clear=await p.evaluate(()=>vaultState(battle.model,battle.scene,0))
      assert.ok(!clear.arrows&&!clear.trail&&!clear.rays&&!clear.flash)
      await p.evaluate(()=>{
        if(!game.cast(game.player,1,{x:1,y:0}))throw Error('Protecting Winds cast failed')
      })
      await step(21)
      const field=await p.evaluate(()=>windState(battle.scene))
      assert.equal(field.inner,Number(high))
      assert.equal(field.outer,2)
      await capture('protection')
      await step(33)
      assert.equal(await p.evaluate(()=>windState(battle.scene).outer),2)
      await step(7)
      assert.equal(await p.evaluate(()=>windState(battle.scene).opacity),0)
      // Protecting Winds guarantees the extra crossbow. Advance to a
      // moment when the left bolt is one sheet cell ahead of the right.
      const ticks=await p.evaluate(()=>{
        const u=game.player,v=game.heroes[5]
        Object.assign(v,{x:u.x+7,y:u.y})
        game.attack(u,v)
        const shots=game.shots.filter(s=>s.u===u)
        if(shots.length!==2||!shots.some(s=>s.dryad&&s.launch))throw Error('Expected both bows to fire')
        return 5
      })
      await step(ticks)
      const cells=await p.evaluate(()=>{
        const count=name=>battle.scene.children.filter(m=>m.visible&&m.name===name)
        const rays=count('Ray_a_0022')
        return {arrows:count('ms_jian_zhuli_001').length,halo:count('Glow_h_0000').length,
          offsets:rays.map(m=>m.material.map.offset.x).sort()}
      })
      assert.deepEqual(cells,{arrows:0,halo:high?0:2,offsets:reduced?[0,0]:[0,.5]})
      await capture('basic')
      const clearBasic=await step(12)
      assert.ok(!clearBasic.active&&!clearBasic.halo)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,quality,canvas?'Canvas':'WebGL','Protecting Winds, Oak Bolt and Vaulting Shot previews, releases and trails passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
