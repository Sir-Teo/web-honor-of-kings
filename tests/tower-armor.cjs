const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,team,flat] of [[1280,720,1,false],[844,390,0,false],[390,844,1,true],[740,320,0,true]]){
      const hasTouch=width<1280
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:'no-preference'})
      p.setDefaultTimeout(10000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(flat)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('for(const drop of game.dew){',`
          window.model=models.get(window.tower)
          window.clock=t
          window.drawn=flat?flat.actors.drawn.has(window.tower):model?.visible
          for(const drop of game.dew){`)
        await route.fulfill({response,body})
      })
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async team=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.time=70
          window.tower=this.defenses.find(u=>u.team===team&&u.lane===1&&u.tier===3)
          window.enemy=team?this.player:this.heroes[5]
          Object.assign(this.player,{x:tower.x-4,y:tower.y+4})
          if(!team)Object.assign(enemy,{x:tower.x+5,y:tower.y-4})
          this.spawnWave()
          Object.assign(this.units.find(u=>u.kind==='minion'&&u.team!==team),{x:tower.x+3,y:tower.y+3})
          this.hurt(enemy,tower,tower.max/3)
          window.heightOfPlate=()=>{
            const m=model.armor.children[0].children.find(c=>c.isSkinnedMesh)
            m.computeBoundingBox()
            return m.boundingBox.max.y
          }
        }
      },team)
      await press('.confirm button')
      await p.waitForFunction(()=>window.model?.armor?.visible&&window.drawn)
      const step=async t=>{
        await p.evaluate(time=>g.time=time,t)
        await p.waitForFunction(time=>clock===time&&drawn,t)
      }
      assert.equal(await p.evaluate(()=>model.armor.children.length),3)
      const initial=await p.evaluate(()=>heightOfPlate())
      await step(72)
      const active=await p.evaluate(()=>heightOfPlate())
      assert.ok(active>initial+1)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/armor'+width+'.jpg'})
      await step(72.6)
      assert.ok(Math.abs(await p.evaluate(()=>heightOfPlate())-active)>.001)
      await p.evaluate(()=>g.hurt(enemy,tower,tower.max/3))
      await step(72.7)
      assert.ok(await p.evaluate(()=>tower.shield===0&&tower.shieldLostAt===72.6&&model.armor.visible))
      await step(73.7)
      assert.ok(await p.evaluate(()=>!model.armor.visible))
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.evaluate(()=>g.hurt(enemy,tower,tower.max/3))
      await step(74)
      assert.ok(await p.evaluate(()=>model.armor.visible&&heightOfPlate()>1))
      await p.evaluate(()=>{g.time=80;g.defend(tower)})
      await step(80.1)
      assert.ok(await p.evaluate(()=>!model.armor.visible&&!tower.shield))
      assert.deepEqual(errors,[])
      console.log(width,height,flat?'Canvas':'WebGL',team?'Red':'Blue','shield rise, idle, break and expiry OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
