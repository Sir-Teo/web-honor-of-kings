const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height] of [[1280,720],[740,320],[320,568]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>hasTouch?p.tap(s):p.click(s)
      p.setDefaultTimeout(15000)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      await press('[name=autoBuy]')
      await press('form.settings .gold')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){window.game=this;this.player.gold=2000}
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#quick[data-seconds]')
      const first=await p.evaluate(()=>game.player.autoOrder.i)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/autobuy'+width+'.jpg'})
      if(hasTouch)await press('#pause')
      else await p.keyboard.press('Escape')
      await p.waitForSelector('#resume')
      const clock=()=>p.evaluate(()=>[game.time,game.player.autoOrder.at,game.player.gold])
      const before=await clock()
      await p.waitForTimeout(350)
      assert.deepEqual(await clock(),before)
      await press('#resume')
      await p.waitForFunction(()=>game.player.buildLog.length===1)
      assert.equal(await p.evaluate(()=>game.player.buildLog[0].item),first)
      await p.waitForSelector('#quick[data-seconds]')
      if(hasTouch)await press('#quick')
      else await p.keyboard.press('v')
      await p.waitForFunction(()=>game.player.buildLog.length===2)
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      await press('[name=autoBuy]')
      await press('#resume')
      await p.waitForSelector('#quick:not([data-seconds])')
      assert.equal(await p.evaluate(()=>game.player.autoOrder),null)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'Countdown, pause, auto purchase, manual purchase and disable passed')
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
