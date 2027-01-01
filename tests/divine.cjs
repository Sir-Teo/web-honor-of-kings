const ribbons=require('../web/assets/lightning.json').map(m=>m.name)
const launchBrowser=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const {fist,ring}=require('../web/assets/divine.json')
const {dart}=require('../web/assets/feathers.json')
async function run(){
  const browser=await launchBrowser(),canvas=process.env.CANVAS==='1'
  try{
    for(const [width,height] of [[1280,720],[390,844],[740,320]]){
      const touch=width!==1280,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{
        if(canvas&&m.text().includes('Error creating WebGL context'))return
        if(m.type()==='error')errors.push(m.text())
      })
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(kind,...args){
          return kind.includes('webgl')?null:get.call(this,kind,...args)
        }
      })
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.route('**/heroes.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('const pool=heroes.slice()',
          'return [110,537,112,174,184,118,166,142,167,538].map(id=>heroes.find(h=>h.id===id))')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Devara")')
      await p.evaluate(async names=>{
        const {Scene}=await import('./lib/three.module.min.js')
        const add=Scene.prototype.add
        Scene.prototype.add=function(...parts){
          if(parts.some(m=>names.includes(m.name)))window.stage=this
          return add.apply(this,parts)
        }
        window.visible=()=>stage.children.filter(m=>m.visible&&names.includes(m.name))
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity;this.time=10;this.until=0
          this.input.camera={x:50,y:50}
          window.step=dt=>tick.call(this,dt)
          for(const [i,id] of [110,537].entries()){
            const u=this.heroes.find(h=>h.hero.id===id)
            Object.assign(u,{x:46,y:47+i*6})
            if(i)Object.assign(u,{legacyUntil:15,thunderHit:13})
            const v=this.add(1,'minion',{x:54,y:u.y},5000,0,0)
            v.skin='warrior1'
            this.attack(u,v)
          }
          step(.03)
        }
      },[fist.name,ring.name])
      await press('.confirm button')
      await p.waitForFunction(name=>window.stage?.getObjectByName(name)&&window.game,dart.name)
      await p.waitForFunction(()=>stage.getObjectByName('Legacy lightning'))
      assert.equal(await p.evaluate(()=>visible().length),0)
      await p.evaluate(()=>step(game.feathers[0].release-game.time))
      await p.waitForFunction(name=>visible().some(m=>m.name===name),ring.name)
      const separation=await p.evaluate(([mesh,flash])=>{
        const feather=stage.getObjectByName(mesh),ring=stage.getObjectByName(flash)
        const origin=Array.from(feather.instanceMatrix.array.slice(12,15))
        return ring.position.distanceTo(ring.position.clone().fromArray(origin))
      },[dart.name,ring.name])
      assert.ok(separation<1e-5,'feather detached from its release ring')
      // Time the formation from the actual release, independent of attack speed.
      await p.evaluate(()=>{
        const u=game.heroes.find(h=>h.hero.id===537)
        step((u.thunderWindup?.at??game.thunderWaves[0].at)+.13-game.time)
      })
      const formation=(bolts,cracks)=>p.waitForFunction(([a,b])=>{
        const light=stage.getObjectByName('Wish lightning'),ground=stage.getObjectByName('Wish cracks')
        return light?.geometry.drawRange.count===6*a&&ground?.geometry.drawRange.count===6*b
      },[bolts,cracks])
      await formation(1,1)
      await p.waitForFunction(names=>stage.children.some(m=>names.includes(m.name)&&m.visible),ribbons)
      assert.ok(await p.evaluate(()=>visible().every(m=>m.matrixWorld.elements.every(Number.isFinite))))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/divine'+width+'.jpg'})
      await p.evaluate(()=>step(.15))
      await formation(3,3)
      await p.evaluate(()=>step(.13))
      await formation(5,6)
      assert.equal(await p.evaluate(name=>stage.getObjectByName(name).visible,fist.name),false)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/wish-end-'+(canvas?'canvas-':'')+width+'.jpg'})
      await p.evaluate(()=>step(.23))
      await formation(0,6)
      assert.equal(await p.evaluate(()=>game.thunderWaves.length),0)
      await p.evaluate(()=>step(.7))
      await formation(0,0)
      await p.waitForFunction(()=>!visible().length)
      await p.waitForFunction(names=>stage.children.every(m=>!names.includes(m.name)||!m.visible),ribbons)
      await p.evaluate(()=>{
        const u=game.heroes.find(h=>h.hero.id===537)
        for(const e of game.units)if(e.kind==='minion')e.hp=0
        Object.assign(u,{x:47.6,y:50.5,next:game.time,busy:game.time,legacyUntil:game.time+5,thunderHit:0})
        const target=game.add(1,'minion',{x:52.4,y:50.5},5000,0,0)
        const relay=game.add(1,'minion',{x:52.4,y:48},5000,0,0)
        target.skin=relay.skin='warrior1'
        target.revealed=relay.revealed=game.time+10
        game.attack(u,target)
        step(u.thunderWindup.at-game.time)
      })
      await p.waitForFunction(()=>stage.getObjectByName('Legacy lightning')?.geometry.drawRange.count===12)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/legacy-link-'+width+'.jpg'})
      await p.evaluate(()=>step(.21))
      await p.waitForFunction(()=>stage.getObjectByName('Legacy lightning').geometry.drawRange.count===6)
      await p.evaluate(()=>step(.4))
      await p.waitForFunction(()=>!stage.getObjectByName('Legacy lightning').visible)
      await p.evaluate(()=>{
        for(const [x,y,color] of [[48,49,'#ffda83'],[49,51,'#e0b4ff'],[52,50,'#9ffaff']])
          game.effect('bolt',game.player,{x,y},color,.32)
      })
      await p.waitForFunction(names=>stage.children.filter(m=>names.includes(m.name)&&m.visible).length===3,ribbons)
      const colors=await p.evaluate(names=>stage.children.filter(m=>names.includes(m.name)&&m.visible)
        .map(m=>m.material.color.getHexString()).sort(),ribbons)
      assert.deepEqual(colors,['9ffaff','e0b4ff','ffda83'])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/arcs'+width+'.jpg'})
      await p.evaluate(()=>step(.4))
      await p.waitForFunction(names=>stage.children.every(m=>!names.includes(m.name)||!m.visible),ribbons)
      await p.evaluate(()=>{
        const u=game.heroes.find(h=>h.hero.id===537)
        const v=game.units.find(e=>e.kind==='minion'&&e.hp)
        Object.assign(v,{x:u.x+2,y:u.y})
        Object.assign(u,{next:game.time,busy:game.time,thunderHit:game.time+3})
        game.attack(u,v)
        step(u.thunderWindup.at-game.time)
      })
      await p.waitForFunction(name=>stage.getObjectByName(name)?.visible,fist.name)
      await formation(0,0)
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','Garuda feather ring, Legacy formation and lightning links OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
