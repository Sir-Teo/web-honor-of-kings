const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const sounds=require('../web/assets/audio/sources.json')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[740,320,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=s=>touch?p.tap(s):p.click(s)
      const heard=id=>p.waitForFunction(n=>played.some(d=>Math.abs(n-d)<3),sounds['voice-538-buy-'+id].samples)
      await p.addInitScript(()=>{
        window.played=[]
        const proto=AudioBufferSourceNode.prototype,start=proto.start
        proto.start=function(...args){
          played.push(Math.round(this.buffer.duration*24000))
          return start.apply(this,args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Ying")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.bot=this.defend=()=>{}
            this.wave=Infinity
            Object.assign(this.player,{gold:2000,preorder:1411})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#quick[aria-label*="Boots of Speed"]')
      if(touch)await press('#quick')
      else await p.keyboard.press('v')
      await heard(1411)
      await press('#shop')
      await press('.equipment nav button:has-text("Boots")')
      await press('.goods button[data-buy]:has(img[src$="/1423.png"])')
      await heard(1423)
      await press('#resume')
      await press('#pause')
      await p.evaluate(()=>{game.settings.autoBuy=true;game.player.preorder=1311})
      await press('#resume')
      await p.waitForSelector('#quick[data-seconds][aria-label*="Ruby"]')
      await p.evaluate(()=>game.player.autoOrder.at=game.time)
      await heard(1311)
      assert.equal(await p.evaluate(()=>game.player.buildLog.length),3)
      assert.deepEqual(errors,[])
      console.log(width,height,'Ying voices on quick buy, boot upgrade and auto-buy')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
