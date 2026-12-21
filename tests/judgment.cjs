const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const {judgment:{travel,ring}}=require('../web/assets/echo.json')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,canvas,quality,legacy] of [
      [1280,720,false,'high',false],[740,320,false,'eco',true],
      [844,390,true,'standard',true],[390,844,true,'eco',false]
    ]){
      const touch=width!==1280
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'judgment-'+name+width+'.jpg'})
      }
      await p.addInitScript(quality=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        window.handGap=(actor,orb,local)=>{
          if(!actor||!orb?.visible)return null
          const rig=actor.transformed.visible?actor.transformed:actor.base
          const side=rig===actor.base?'R':'L'
          const point=rig.getObjectByName('Bip001 '+side+' Hand').getWorldPosition(orb.position.clone())
          return (local?actor.worldToLocal(point):point).distanceTo(orb.position)
        }
      },quality)
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000',
          'if(skillSlot===1&&window.at!=null)now=skillStart+1000*window.at;let t=(now-played)/1000')
          .replace('renderer.render(scene,camera)',`
            renderer.render(scene,camera)
            if(pick.id===537&&model.showSkill&&skillSlot===1){
              window.menu={gap:handGap(model,model.getObjectByName('tuan'),true),
                at:window.at,legacy:model.transformed.visible,recovery:followUps?.length===0}
            }`)
        await route.fulfill({response,body})
      })
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(name,...args){
          if(this.id==='world'&&name.startsWith('webgl'))return null
          return get.call(this,name,...args)
        }
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('radar.draw(ctx,left,top',`
          window.view={flat:!!flat,ready:!!fx.echo&&models.has(player),t:frames.flight.time,sight:game.units===window.allUnits,
            gap:handGap(models.get(player),skillScene.getObjectByName('tuan'),false),
            reduced:reduced.matches,parts:skillScene.children.filter(m=>m.visible).map(m=>({
              name:m.name,size:m.scale.x,x:m.position.x,y:m.position.y,texture:m.material?.map?.image?.src
            }))}
          radar.draw(ctx,left,top`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Devara")')
      if(legacy){
        await press('.skills button[title="Millennium Echo"]')
        await p.waitForSelector('.skills img[src$="537-1-legacy.png"]')
      }
      await p.evaluate(()=>window.at=.004)
      await press('.skills button:nth-child(2)')
      await p.waitForFunction(()=>window.menu?.gap!=null)
      const preview=await p.evaluate(()=>menu)
      assert.equal(preview.legacy,legacy)
      assert.ok(preview.gap<.001,JSON.stringify(preview))
      await capture('release')
      await p.evaluate(()=>window.at=.7)
      await p.waitForFunction(()=>menu.at===.7&&menu.recovery)
      assert.ok(await p.evaluate(()=>menu.gap>0))
      await p.evaluate(async legacy=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=10
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          // The river wall at (56,50) blocks knockback. Keep the line open.
          // Legacy expires mid-cast. The original rig must finish the release.
          Object.assign(this.player,{x:50,y:48,level:4,ranks:[2,1,1],legacyUntil:legacy?10.002:0})
          window.foe=this.heroes[5]
          Object.assign(foe,{x:56,y:48,hp:20000,max:20000,exposed:30})
          this.cast(this.player,1,{x:1,y:0,distance:9})
          window.allUnits=this.units
          window.step=target=>{
            while(this.time<target-1e-9)tick.call(this,Math.min(1/60,target-this.time))
            window.allUnits=this.units
          }
        }
      },legacy)
      await press('.confirm button')
      await p.waitForFunction(()=>window.view?.ready&&window.view.t===10)
      assert.equal(await p.evaluate(()=>view.flat),canvas)
      const parts=()=>p.evaluate(name=>({
        gap:view.gap,orb:view.parts.find(m=>m.name==='tuan'),
        glow:view.parts.find(m=>m.name===name&&m.texture?.endsWith('judgment-glow.png')),
        hp:foe.hp,x:foe.x,detonate:game.judgments[0]?.detonate,hit:game.fx.find(f=>f.judgment)?.start
      }),ring.name)
      const at=async time=>{
        await p.evaluate(t=>step(t),time)
        await p.waitForFunction(()=>view.t===game.time)
        return parts()
      }
      const fog=async()=>{
        await p.evaluate(()=>game.units=allUnits.filter(u=>u.team!==game.player.team))
        await p.waitForFunction(()=>!view.sight)
        const {orb,glow}=await parts()
        assert.ok(!orb&&!glow)
        await p.evaluate(()=>game.units=allUnits)
        await p.waitForFunction(()=>view.sight)
      }
      assert.ok(!(await at(10.003)).orb)
      const release=await at(10.004)
      assert.ok(release.gap!=null&&release.gap<.005,JSON.stringify(release))
      const flight=await at(10.104)
      assert.ok(flight.orb.x>52&&flight.orb.x<53&&!flight.glow)
      assert.ok(flight.orb.y>travel.height&&flight.orb.y<release.orb.y)
      assert.ok(Math.abs(flight.orb.size-travel.size*travel.scale*travel.frames[3][0])<1e-5)
      await capture('flight')
      const level=await at(10.2)
      assert.ok(Math.abs(level.orb.x-53.7)<1e-5)
      assert.equal(level.orb.y,travel.height)
      const waiting=await at(10.35)
      const blast=54+(.5-3.5/16)*2.5
      assert.ok(waiting.detonate===10.5&&waiting.hp===20000)
      assert.ok(waiting.orb.x>54&&waiting.orb.x<blast)
      assert.ok(Math.abs(waiting.glow.x-blast)<1e-5)
      assert.ok(Math.abs(waiting.glow.size*Math.max(...ring.position)-2)<1e-5)
      await capture('warning')
      await fog()
      assert.equal((await at(waiting.detonate-.001)).hp,20000)
      const hit=await at(waiting.detonate+.105)
      assert.ok(hit.hp<20000&&hit.x>56)
      assert.ok(hit.orb.size>4&&hit.glow.size<waiting.glow.size)
      assert.ok(Math.abs(hit.orb.x-blast)<1e-5)
      await capture('burst')
      await fog()
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>view.reduced)
      assert.ok((await parts()).orb.size<hit.orb.size)
      const late=await at(hit.hit+.55)
      assert.ok(!late.orb&&late.glow)
      const end=await at(hit.hit+.71)
      assert.ok(!end.orb&&!end.glow)
      assert.equal(end.hp,hit.hp)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',quality,legacy?'Legacy':'base','hand alignment, recovery, flight, warning, vision, impact and expiry passed')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
