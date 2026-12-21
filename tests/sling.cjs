const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const prefix=process.env.BOW_CAPTURE
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high',false],[740,320,'eco',false],[390,844,'standard',true]]){
      const touch=width<1000,low=quality==='eco'
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      const errors=[]
      const textures=new Set()
      p.on('request',r=>{
        const match=r.url().match(/\/assets\/sling-(ring|glow|trail)\.png$/)
        if(match)textures.add(match[1])
      })
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(16000)
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async name=>{
        if(prefix)await p.screenshot({path:prefix+'sling-'+name+width+'.jpg'})
      }
      await p.addInitScript(({quality,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(flat){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:get.call(this,type,...args)}
        }
        window.measure=(root,actor,local)=>{
          const shown=name=>root.getObjectByName(name)?.visible
          const blade=root.getObjectByName('bishou_lanlingwang_wjf_01')
          const palm=side=>{
            const p=actor.getObjectByName('Bip001 '+side+' Hand').getWorldPosition(blade.position.clone())
            return local?actor.worldToLocal(p):p
          }
          return {blade:!!blade?.visible,trail:!!shown('trail_wjf_003'),ring:!!shown('cjb_wjf_01'),
            flash:!!shown('fangpian_van_03'),roll:blade?.rotation.z,
            gap:blade?.visible?palm('L').lerp(palm('R'),.5).distanceTo(blade.position):null}
        }
      },{quality,flat})
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000','let t=window.at??(now-played)/1000')
          .replace('renderer.render(scene,camera)','renderer.render(scene,camera);if(model.showSkill)window.menu={t,skillSlot,...measure(model,model,true)}')
        await route.fulfill({response,body})
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('skills.draw(hidden,visible,models,reduced.matches,aspect)',
          '$&;if(fx.gao&&models.has(player))window.live={t:frames.flight.time,flat:!!flat,...measure(skillScene,models.get(player),false)}')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Gao Changgong")')
      await p.waitForFunction(()=>window.menu)
      const preview=async t=>{
        await p.evaluate(t=>window.at=t,t)
        await p.waitForFunction(t=>menu.skillSlot===1&&menu.t===t,t)
        return p.evaluate(()=>menu)
      }
      await p.evaluate(()=>window.at=.2)
      await press('.skills button:nth-child(2)')
      assert.equal((await preview(.2)).blade,false)
      const release=await preview(7/30)
      assert.ok(release.blade&&release.gap<.001,JSON.stringify(release))
      const flight=await preview(10/30)
      assert.equal(flight.trail,!low)
      assert.ok(flight.roll>1)
      await capture('preview')
      const burst=await preview(.87)
      assert.ok(!burst.blade&&burst.flash&&burst.ring===!low,JSON.stringify(burst))
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          g.bot=g.defend=()=>{}
          g.wave=Infinity
          Object.assign(g.player,{x:42,y:50,ranks:[1,1,1]})
          Object.assign(g.heroes[5],{x:51.5,y:50,hp:9000,max:9000})
          g.cast(g.player,1,{x:1,y:0})
          window.step=count=>{for(let i=0;i<count;i++)tick.call(g,1/30)}
          step(6)
        }
      })
      await press('.confirm button')
      const step=async count=>{
        await p.waitForFunction(()=>window.g&&window.live&&live.t===g.time)
        await p.evaluate(n=>step(n),count)
        await p.waitForFunction(()=>live.t===g.time)
        return p.evaluate(()=>live)
      }
      assert.equal((await step(0)).blade,false)
      const hand=await step(1)
      assert.equal(hand.flat,flat)
      assert.ok(hand.blade&&hand.gap<.005,JSON.stringify(hand))
      const flying=await step(3)
      assert.ok(flying.blade&&flying.trail===!low&&flying.roll>1,JSON.stringify(flying))
      await capture('flight')
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>live.roll===0&&!live.trail&&live.blade)
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.waitForFunction(()=>live.roll>1)
      assert.ok(!(await step(7)).blade)
      const impact=await step(4)
      assert.ok(!impact.trail&&impact.flash&&impact.ring===!low,JSON.stringify(impact))
      await capture('impact')
      const later=await step(8)
      assert.ok(!later.flash&&!later.ring&&await p.evaluate(()=>g.heroes[5].dagger.until>g.time))
      assert.deepEqual([...textures].sort(),low?['glow']:['glow','ring','trail'])
      assert.deepEqual(errors,[])
      console.log(width,quality,flat?'Canvas':'WebGL','Sling hand alignment, flight, reduced motion and impact passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
