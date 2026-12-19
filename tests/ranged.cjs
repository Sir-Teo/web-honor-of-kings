const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=Object.values(require('../web/assets/ranged.json')).map(p=>p.name)
names.push(require('../web/assets/flames.json').ball.name)
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height] of [[1280,720],[390,844],[740,320]]){
      const touch=width!==1280,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.route('**/heroes.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('const pool=heroes.slice()',`
          return [109,142,112,174,184,118,166,105,167,538].map(id=>heroes.find(h=>h.id===id))
          const pool=heroes.slice()`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Daji")')
      await p.evaluate(async names=>{
        const {Scene}=await import('./lib/three.module.min.js')
        const add=Scene.prototype.add
        Scene.prototype.add=function(...parts){
          if(parts.some(m=>names.includes(m.name)))window.stage=this
          return add.apply(this,parts)
        }
        window.active=()=>stage.children.filter(m=>m.visible&&names.includes(m.name))
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity;this.time=10;this.until=0
          this.input.camera={x:50,y:50}
          window.step=dt=>tick.call(this,dt)
          for(const [i,id] of [109,184,112,118,142].entries()){
            const u=this.heroes.find(h=>h.hero.id===id)
            Object.assign(u,{x:46,y:42+i*4})
            const v=this.add(1-u.team,'minion',{x:54,y:u.y},5000,0,0)
            v.skin='warrior'+v.team
            this.attack(u,v)
          }
          step(.03)
        }
      },names)
      await press('.confirm button')
      await p.waitForFunction(()=>window.game)
      assert.equal(await p.evaluate(()=>window.stage?active().length:0),0)
      await p.evaluate(()=>step(.16))
      await p.waitForFunction(()=>window.stage&&active().length===5)
      assert.deepEqual(await p.evaluate(()=>active().map(m=>m.name).sort()),names.slice().sort())
      if(process.env.CAPTURE)await p.screenshot({path:'.work/ranged'+width+'.jpg'})
      await p.evaluate(()=>step(.35))
      await p.waitForFunction(()=>!active().length)
      // Replay the same shot with sight lost on opposite sides of release.
      for(const released of [false,true]){
        await p.evaluate(released=>{
          const u=game.player
          const victim=window.victim=game.heroes.find(h=>h.team!==u.team)
          Object.assign(u,{x:47,y:50})
          Object.assign(victim,{x:54,y:50,hiddenUntil:0})
          game.time+=2
          game.lockHero(victim)
          game.attack(u,victim)
          const delay=game.shots[0].launch.at-game.time
          step(delay+(released?.005:-.005))
          window.before=victim.hp
          victim.hiddenUntil=game.time+2
          step(.02)
        },released)
        await p.waitForFunction(n=>active().length===n,Number(released))
        assert.equal(await p.evaluate(()=>game.lockedHero()),null)
        assert.equal(await p.evaluate(()=>game.shots.length),Number(released))
        await p.evaluate(()=>step(.4))
        await p.waitForFunction(()=>!active().length)
        assert.equal(await p.evaluate(()=>victim.hp<before),released)
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'Five firing motions, projectile meshes and cleanup OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
