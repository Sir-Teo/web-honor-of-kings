const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8500)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.addInitScript(()=>{
        window.started=[];window.stopped=[]
        const proto=AudioBufferSourceNode.prototype,start=proto.start,stop=proto.stop
        proto.start=function(...args){started.push(this.buffer.duration);return start.apply(this,args)}
        proto.stop=function(...args){stopped.push(this.buffer.duration);return stop.apply(this,args)}
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(15)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            this.wave=Infinity
            this.bot=()=>{};this.defend=()=>{}
            Object.assign(this.player,{x:50,y:50,hp:1000,mana:0})
            window.game=this
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const buttons=await p.locator('#recall,#recovery,#common,#shadow,#attack,.aux,.spell,#stick:visible').evaluateAll(els=>els.map(b=>b.getBoundingClientRect().toJSON()))
      for(const [i,a] of buttons.entries()){
        assert.ok(a.x>=0&&a.y>=0&&a.right<=width&&a.bottom<=height)
        for(const b of buttons.slice(i+1)){
          const separation=Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2)
          assert.ok(separation>=(a.width+b.width)/2-1,'overlapping buttons')
        }
      }
      const recall=()=>hasTouch?press('#recall'):p.keyboard.press('f')
      await recall()
      await p.waitForSelector('#recall.channel')
      await p.waitForFunction(()=>started.some(d=>Math.abs(d-8.94)<.02))
      if(hasTouch)await recall()
      else{
        await p.keyboard.down('a')
        await p.waitForFunction(()=>game.player.recall===0)
        await p.keyboard.up('a')
      }
      await p.waitForFunction(()=>stopped.some(d=>Math.abs(d-8.94)<.02))
      if(hasTouch)await press('#recovery')
      else await p.keyboard.press('h')
      await p.waitForSelector('#recovery.cool.active')
      await p.waitForFunction(()=>started.some(d=>Math.abs(d-2.534)<.02)&&game.player.hp>1000)
      await p.evaluate(()=>game.hurt(game.heroes[5],game.player,10))
      await p.waitForSelector('#recovery.cool:not(.active)')
      assert.equal(await p.evaluate(()=>game.player.commonReady),0)
      assert.deepEqual(errors,[])
      console.log(width,height,'utility layout, audio cancellation, Recovery and cooldown OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
