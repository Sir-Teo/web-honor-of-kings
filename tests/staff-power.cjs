const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const watchActor=require('./watch-actor.cjs')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(10000)
      await watchActor(p)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Wukong")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.defend=()=>{}
            this.bot=()=>{}
            Object.assign(this.player,{x:48,y:50,ranks:[1,1,1],level:4})
            Object.assign(this.heroes[5],{x:53,y:50})
          }
          tick.call(this,dt)
        }
        window.lights=()=>world.children.filter(m=>m.visible&&m.name==='liu_van_01')
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.actor?.staff&&window.game?.time>0)
      assert.equal(await p.evaluate(()=>lights().length),0)
      if(hasTouch)await press('.spell.s0')
      else await p.keyboard.press('q')
      await p.waitForFunction(()=>lights().length===2&&game.player.empowered>game.time)
      for(let i=0;i<3;i++){
        const ends=await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
          const inverse=actor.staff.matrixWorld.clone().invert()
          resolve(lights().map(m=>m.position.clone().setFromMatrixPosition(m.matrixWorld).applyMatrix4(inverse).toArray()))
        })))
        assert.equal(ends.length,2)
        assert.ok(ends.every(([x,y,z])=>Math.hypot(x,y)<.01&&Math.abs(Math.abs(z)-1.504)<.001))
        assert.ok(ends[0][2]*ends[1][2]<0)
      }
      await p.waitForFunction(()=>game.player.shroud<=game.time&&lights().length===2)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/staff-battle'+width+'.jpg'})
      await p.waitForFunction(()=>game.player.busy<=game.time)
      if(hasTouch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>game.player.staffCombo===1&&!lights().length)
      assert.deepEqual(errors,[])
      console.log(width,height,'empowered staff alignment and consumption passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
