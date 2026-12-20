// Chromium's input protocol dispatches the two fingers independently.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height] of [[740,320],[360,780]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(10000)
      const cdp=await p.context().newCDPSession(p)
      const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const center=async(selector,id=2)=>{
        const {x,y,width,height}=await p.locator(selector).boundingBox()
        return {id,x:x+width/2,y:y+height/2}
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#play')
      await p.tap('.roster button:has-text("Gao")')
      await p.tap('#commonPick')
      await p.tap('[data-common=teleport]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          // Keep the simulation still so the next tick cannot interrupt
          // Recall due to the joystick before we inspect the button actions.
          if(window.game)return
          tick.call(this,dt)
          window.game=this
          this.player.hp-=500
          this.settings.holdSkillInfo=false
          window.actions=[]
          for(const id of ['recovery','recall','common','shadow']){
            document.getElementById(id).addEventListener('click',()=>actions.push(id))
          }
        }
      })
      await p.tap('.confirm button')
      await p.waitForFunction(()=>window.game)
      const stick=await center('#stick',1),move={...stick,x:stick.x+32}
      await touch('touchStart',stick)
      await touch('touchMove',move)
      const tap=async selector=>{
        const point=await center(selector)
        await touch('touchStart',move,point)
        await touch('touchEnd',point)
      }
      for(const selector of ['#recovery','#shadow','#recall','#common']){
        const point=await center(selector),away={id:2,x:width/2,y:height/2}
        await touch('touchStart',move,point)
        await touch('touchMove',move,away)
        await touch('touchEnd',away)
      }
      assert.deepEqual(await p.evaluate(()=>actions),[])
      await p.evaluate(()=>game.settings.holdSkillInfo=true)
      for(const selector of ['#shadow','#common']){
        const point=await center(selector)
        await touch('touchStart',move,point)
        await p.waitForSelector('#skillTip')
        await touch('touchEnd',point)
        await p.waitForSelector('#skillTip',{state:'hidden'})
      }
      assert.deepEqual(await p.evaluate(()=>actions),[])
      await p.evaluate(enabled=>game.settings.holdSkillInfo=enabled,width===360)
      await tap('#recovery')
      await tap('#shadow')
      await tap('#recall')
      await tap('#common')
      assert.deepEqual(await p.evaluate(()=>actions),['recovery','shadow','recall','common'])
      assert.ok(await p.evaluate(()=>game.input.move.x>0&&game.player.recoveryReady>game.time&&
        game.player.shadowReady>game.time&&game.player.recall>game.time))
      assert.ok(await p.isVisible('#portalMap'))
      await touch('touchEnd')
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
