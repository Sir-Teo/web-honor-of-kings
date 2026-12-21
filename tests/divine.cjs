const ribbons=require('../web/assets/lightning.json').map(m=>m.name)
const launchBrowser=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const {fist,ring}=require('../web/assets/divine.json')
const {dart}=require('../web/assets/feathers.json')
async function run(){
  const browser=await launchBrowser()
  try{
    for(const [width,height] of [[1280,720],[390,844],[740,320]]){
      const touch=width!==1280,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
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
      await p.waitForFunction(()=>window.stage&&window.game)
      assert.equal(await p.evaluate(()=>visible().length),0)
      await p.evaluate(()=>step(game.feathers[0].release-game.time))
      await p.waitForFunction(name=>visible().some(m=>m.name===name),ring.name)
      const separation=await p.evaluate(([mesh,flash])=>{
        const feather=stage.getObjectByName(mesh),ring=stage.getObjectByName(flash)
        const origin=Array.from(feather.instanceMatrix.array.slice(12,15))
        return ring.position.distanceTo(ring.position.clone().fromArray(origin))
      },[dart.name,ring.name])
      assert.ok(separation<1e-5,'feather detached from its release ring')
      await p.evaluate(()=>step(10.28-game.time))
      await p.waitForFunction(name=>visible().some(m=>m.name===name),fist.name)
      await p.waitForFunction(names=>stage.children.some(m=>names.includes(m.name)&&m.visible),ribbons)
      assert.ok(await p.evaluate(()=>visible().every(m=>m.matrixWorld.elements.every(Number.isFinite))))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/divine'+width+'.jpg'})
      const x=await p.evaluate(name=>stage.getObjectByName(name).position.x,fist.name)
      await p.evaluate(()=>step(.09))
      await p.waitForFunction(([name,x])=>stage.getObjectByName(name).position.x>x+2,[fist.name,x])
      await p.evaluate(()=>step(.3))
      await p.waitForFunction(()=>!visible().length)
      await p.waitForFunction(names=>stage.children.every(m=>!names.includes(m.name)||!m.visible),ribbons)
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
      assert.deepEqual(errors,[])
      console.log(width,height,'Garuda feather ring and transformed Devara fist OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
