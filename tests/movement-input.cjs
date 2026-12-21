// Measure one simulation second of the live browser inputs on open mid ground.
// Chromium CDP supplies independent touch drags on portrait and landscape screens.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[844,390,true],[390,844,true]]){
      if(touch&&browser.browserType().name()!=='chromium')continue
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Angela")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {tickRate}=await import('./match-clock.js')
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.wave=Infinity
            this.bot=()=>{}
            this.settings.autoBuy=false
          }
          const u=this.player,s=window.sample
          if(s&&!s.done&&!s.steps){
            Object.assign(u,{x:48,y:50,runDistance:0})
            s.start=this.time
            s.speed=this.walkSpeed(u)
          }
          tick.call(this,dt)
          if(s&&!s.done&&++s.steps===tickRate){
            s.seconds=this.time-s.start
            s.walked=u.runDistance
            s.distance=Math.hypot(u.x-48,u.y-50)
            s.done=true
          }
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>0)
      const session=touch&&await p.context().newCDPSession(p)
      for(const diagonal of [false,true]){
        if(touch){
          const b=await p.locator('#stick').boundingBox()
          const point={x:b.x+b.width/2,y:b.y+b.height/2}
          const move={x:point.x+32,y:point.y-(diagonal?32:0)}
          for(const [type,pos] of [['touchStart',point],['touchMove',move]])
            await session.send('Input.dispatchTouchEvent',{type,touchPoints:[pos]})
        }else{
          await p.keyboard.down('d')
          if(diagonal)await p.keyboard.down('w')
        }
        await p.waitForFunction(diag=>game.input.move.x>.2&&(diag?game.input.move.y<-.2:Math.abs(game.input.move.y)<.1),diagonal)
        await p.evaluate(()=>{window.sample={steps:0}})
        await p.waitForFunction(()=>window.sample.done)
        const s=await p.evaluate(()=>sample)
        assert.ok(Math.abs(s.seconds-1)<1e-7)
        for(const value of [s.walked,s.distance])assert.ok(Math.abs(value-s.speed)<1e-6,JSON.stringify(s))
        if(touch)await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        else{
          await p.keyboard.up('d')
          if(diagonal)await p.keyboard.up('w')
        }
        await p.waitForFunction(()=>!game.input.move.x&&!game.input.move.y)
        console.log(width,touch?'stick':'keyboard',diagonal?'diagonal':'straight',s.walked.toFixed(3),'units/s')
      }
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
