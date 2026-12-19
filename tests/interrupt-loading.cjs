const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,touch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(13000)
      const press=s=>touch?page.tap(s):page.click(s)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      let release
      const wait=new Promise(resolve=>release=resolve)
      const requested=page.waitForRequest('**/warrior0.json')
      await page.route('**/warrior0.json',async route=>{await wait;await route.continue()})
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await press('.confirm button')
      await requested
      await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
      release()
      await page.waitForSelector('#resume')
      assert.equal(await page.textContent('.pauseMenu header strong'),'Paused · 00:00')
      assert.equal(await page.evaluate(()=>!!window.game),false)
      await press('#resume')
      await page.waitForFunction(()=>window.game?.time>.1)
      if(!touch)await page.keyboard.down('w')
      const time=await page.evaluate(()=>{
        window.currentMatch=game
        window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))
        window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))
        return game.time
      })
      await page.waitForSelector('#resume')
      if(touch)await page.setViewportSize({width:height,height:width})
      await page.waitForTimeout(180)
      assert.equal(await page.evaluate(()=>game.time),time)
      await press('#resume')
      await page.waitForFunction(t=>game.time>t+.1,time)
      assert.ok(await page.evaluate(()=>game===currentMatch&&!game.input.move.x&&!game.input.move.y))
      assert.deepEqual(errors,[])
      await page.close()
      console.log(width,height,'Loading interruption, page hide and explicit resume OK')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
