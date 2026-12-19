const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const {judgment:{travel,ring}}=require('../web/assets/echo.json')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,canvas] of [[1280,720,false],[844,390,true],[390,844,true]]){
      const touch=width!==1280
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/judgment-'+name+width+'.jpg'})
      }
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
          window.view={flat:!!flat,ready:!!fx.echo,t:game.time,sight:game.units===window.allUnits,
            reduced:reduced.matches,parts:skillScene.children.filter(m=>m.visible).map(m=>({
              name:m.name,size:m.scale.x,x:m.position.x,y:m.position.y,texture:m.material?.map?.image?.src
            }))}
          radar.draw(ctx,left,top`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Devara")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=10
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
          window.foe=this.heroes[5]
          Object.assign(foe,{x:56,y:50,hp:20000,max:20000,exposed:30})
          this.cast(this.player,1,{x:1,y:0,distance:9})
          window.allUnits=this.units
          window.step=target=>{
            while(this.time<target-1e-9)tick.call(this,Math.min(1/60,target-this.time))
            window.allUnits=this.units
          }
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.view?.ready&&window.view.t===10)
      assert.equal(await p.evaluate(()=>view.flat),canvas)
      const parts=()=>p.evaluate(name=>({
        orb:view.parts.find(m=>m.name==='tuan'),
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
      assert.ok(!(await at(10.1)).orb)
      const flight=await at(10.22)
      assert.ok(Math.abs(flight.orb.x-52.5)<1e-5&&!flight.glow)
      assert.equal(flight.orb.y,travel.height)
      assert.ok(Math.abs(flight.orb.size-travel.size*travel.scale*travel.frames[3][0])<1e-5)
      await capture('flight')
      const waiting=await at(10.55)
      assert.ok(waiting.detonate>10.7&&waiting.hp===20000)
      assert.equal(waiting.orb.x,56)
      assert.equal(waiting.glow.x,56)
      assert.ok(Math.abs(waiting.glow.size*Math.max(...ring.position)-4)<1e-5)
      await capture('warning')
      await fog()
      assert.equal((await at(waiting.detonate-.001)).hp,20000)
      const hit=await at(waiting.detonate+.105)
      assert.ok(hit.hp<20000&&hit.x>56)
      assert.ok(hit.orb.size>4&&hit.glow.size<waiting.glow.size)
      assert.equal(hit.orb.x,56)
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
      console.log(width,height,canvas?'Canvas':'WebGL','flight, warning, vision, impact and expiry passed')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
