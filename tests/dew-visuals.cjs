const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,canvas] of [[1280,720,false],[740,320,false],[390,844,true]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(canvas){
        await p.emulateMedia({reducedMotion:'reduce'})
        await p.route('**/canvas-stage.js',async route=>{
          const response=await route.fetch()
          const body=(await response.text()).replace('if(!depth)return',`$&
            if(scene.name==='ms_buxuehua_lxy_001'){
              window.ringBuilds=(window.ringBuilds||0)+1
              window.ringLayer=domElement
            }`)
          await route.fulfill({response,body})
        })
        await p.addInitScript(()=>{
          const draw=CanvasRenderingContext2D.prototype.drawImage
          window.ringDraws=0
          CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
            if(image===window.ringLayer)ringDraws++
            return draw.call(this,image,...args)
          }
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        })
      }
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('for(const drop of game.dew){',`
          window.clock=t
          window.flower=models.get(game.dew[1])
          window.drawn=flat?flat.actors.drawn.has(game.dew[1]):flower?.visible
          window.halo=scene.children.filter(m=>m.name==='ms_buxuehua_lxy_001')[1]
          for(const drop of game.dew){`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const proto=CanvasRenderingContext2D.prototype,fillText=proto.fillText
        proto.fillText=function(text,...args){
          if(String(text).startsWith('Dew · '))window.dewLabel=text
          return fillText.call(this,text,...args)
        }
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          const d=this.dew[1]
          this.time=55
          Object.assign(this.player,{x:d.x-4,y:d.y+3,hp:1200})
        }
      })
      await press('.confirm button')
      const shot=phase=>process.env.CAPTURE&&p.screenshot({path:'.work/dew-'+phase+width+'.jpg',quality:93})
      await p.waitForFunction(()=>window.drawn&&window.halo?.visible&&clock===55)
      const seed=await p.evaluate(()=>{
        window.span=()=>{
          flower.updateMatrixWorld(true)
          const m=flower.children.find(m=>m.isSkinnedMesh)
          m.computeBoundingBox()
          return m.boundingBox.max.x-m.boundingBox.min.x
        }
        return [span(),halo.geometry.drawRange.count]
      })
      assert.equal(seed[1],58*24)
      await shot('seed')
      if(canvas){
        const counts=await p.evaluate(async()=>{
          const before=ringDraws
          for(let i=1;i<=6;i++){
            game.time=55+i/30
            await new Promise(requestAnimationFrame)
          }
          return {builds:ringBuilds,draws:ringDraws-before}
        })
        assert.equal(counts.builds,1)
        assert.ok(counts.draws>=5)
      }
      await p.evaluate(()=>game.time=59)
      await p.waitForFunction(()=>window.clock===59)
      const opening=await p.evaluate(()=>span())
      if(canvas)assert.ok(Math.abs(opening-seed[0])<1e-5)
      else assert.ok(opening>seed[0]*1.75)
      await p.evaluate(()=>game.time=61)
      await p.waitForFunction(()=>clock===61&&drawn)
      assert.ok(await p.evaluate(()=>span())>seed[0]*1.75)
      assert.equal(await p.evaluate(()=>halo.geometry.drawRange.count),64*24)
      if(canvas)assert.equal(await p.evaluate(()=>ringBuilds),3)
      await shot('open')
      await p.evaluate(()=>{
        const d=game.dew[1]
        Object.assign(game.player,{x:d.x,y:d.y})
        game.collectDew()
        game.time=62
      })
      await p.waitForFunction(()=>clock===62)
      assert.ok(await p.evaluate(()=>halo.geometry.drawRange.count===0&&flower.scale.y<1))
      // This pair of exact tick times subtracts to 10.000000000000014.
      await p.evaluate(()=>{
        window.dewLabel=null
        game.dew[1].ready=4058/30
        game.time=3758/30
      })
      await p.waitForFunction(()=>clock===3758/30)
      assert.equal(await p.evaluate(()=>window.dewLabel),'Dew · 10s')
      await p.evaluate(()=>{game.dew[1].tower.hp=0;game.time=63})
      await p.waitForFunction(()=>clock===63)
      assert.ok(await p.evaluate(()=>!drawn&&!halo.visible))
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas reduced motion':'WebGL','bud, bloom, ring and removal OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
